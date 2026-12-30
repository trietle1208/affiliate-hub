import { spawn } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const { POSTGRES_USER, POSTGRES_DB } = process.env;

/** Chạy lệnh của Postgres trong container, để máy không phải cài psql đúng phiên bản. */
function inContainer(command: string, ...args: string[]) {
  if (!POSTGRES_USER || !POSTGRES_DB) throw new Error("Thiếu POSTGRES_USER hoặc POSTGRES_DB trong .env.local");
  const child = spawn(
    "docker",
    ["compose", "--env-file", ".env.local", "exec", "-T", "postgres", command, "-U", POSTGRES_USER, "-d", POSTGRES_DB, ...args],
    { stdio: ["pipe", "pipe", "inherit"] },
  );
  const done = new Promise<void>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${command} dừng với mã ${code}`))));
  });
  return { child, done };
}

async function backup() {
  await mkdir("backups", { recursive: true });
  const time = new Date().toLocaleString("sv-SE").replace(" ", "_").replaceAll(":", "");
  const file = join("backups", `${POSTGRES_DB}_${time}.sql`);
  // Ghi ra file tạm trước: dừng giữa chừng thì không để lại một bản trông như đủ.
  const part = `${file}.part`;
  const { child, done } = inContainer("pg_dump", "--no-owner");
  child.stdin.end();
  try {
    await Promise.all([pipeline(child.stdout, createWriteStream(part, { mode: 0o600 })), done]);
    await rename(part, file);
  } catch (e) {
    await rm(part, { force: true });
    throw e;
  }
  console.log(`đã lưu ${file} (${Math.ceil((await stat(file)).size / 1024)} KB). Ảnh nằm riêng ở data/uploads, cần chép kèm.`);
}

async function restore(file: string | undefined) {
  if (!file) throw new Error("Thiếu tên file: npm run db:restore backups/<file>.sql");
  // pg_dump ghi dòng này ở cuối; thiếu là file bị cắt hoặc không phải bản backup.
  if (!(await readFile(file, "utf8")).includes("-- PostgreSQL database dump complete"))
    throw new Error(`${file} không phải bản backup đầy đủ`);

  const ask = createInterface({ input: process.stdin, output: process.stdout });
  ask.on("close", () => process.stdin.pause());
  const answer = await Promise.race([
    ask.question(`Toàn bộ dữ liệu đang có trong DB "${POSTGRES_DB}" sẽ bị thay bằng ${file}. Gõ tên DB để tiếp tục: `),
    new Promise<string>((resolve) => ask.on("close", () => resolve(""))),
  ]);
  ask.close();
  if (answer.trim() !== POSTGRES_DB) return console.log("đã hủy, dữ liệu giữ nguyên");

  // Một transaction: lỗi giữa chừng thì dữ liệu cũ còn nguyên.
  const { child, done } = inContainer("psql", "--quiet", "--single-transaction", "--set", "ON_ERROR_STOP=1", "--output", "/dev/null");
  child.stdout.resume();
  async function* input() {
    // Tạo lại đúng như Postgres tạo sẵn, để lần backup sau không khác bản gốc
    yield `set client_min_messages = warning;
      drop schema public cascade;
      create schema public authorization pg_database_owner;
      comment on schema public is 'standard public schema';
      grant usage on schema public to public;\n`;
    yield* createReadStream(file!);
  }
  await Promise.all([pipeline(Readable.from(input()), child.stdin), done]);
  console.log(`đã khôi phục từ ${file}`);
}

const [command, file] = process.argv.slice(2);
(command === "restore" ? restore(file) : backup()).catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});

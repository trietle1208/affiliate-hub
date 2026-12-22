import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { sql } from "../lib/db";

const dir = join(process.cwd(), "db", "migrations");

async function main() {
  await sql`create table if not exists _migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  )`;
  const applied = new Set((await sql`select name from _migrations`).map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

  let count = 0;
  for (const file of files) {
    if (applied.has(file)) continue;
    // Mỗi file một transaction: lỗi giữa chừng thì không để lại bảng dở dang.
    await sql.begin(async (tx) => {
      await tx.file(join(dir, file));
      await tx`insert into _migrations (name) values (${file})`;
    });
    console.log(`đã chạy ${file}`);
    count++;
  }
  if (count === 0) console.log("không có migration mới");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => sql.end());

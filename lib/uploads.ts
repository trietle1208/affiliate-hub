import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { IMAGE_TYPES } from "@/lib/schemas";

const DIR = join(process.cwd(), "data", "uploads");
const NAME = /^[0-9a-f-]+\.(jpg|jpeg|png|webp)$/;

/** Lưu ảnh đã qua ImageInput, trả về tên file để ghi vào DB. */
export async function saveImage(file: File) {
  const name = `${randomUUID()}.${IMAGE_TYPES[file.type as keyof typeof IMAGE_TYPES]}`;
  await mkdir(DIR, { recursive: true });
  await writeFile(join(DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}

/** null nếu tên không hợp lệ hoặc file không có. */
export async function readImage(name: string) {
  const ext = NAME.exec(name)?.[1];
  if (!ext) return null;
  try {
    return { data: await readFile(join(DIR, name)), type: `image/${ext === "jpg" ? "jpeg" : ext}` };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

/** Dọn file không còn bản ghi nào dùng. Không xóa được thì chỉ thừa một file, không làm hỏng việc đang làm. */
export async function removeImage(name: string | null) {
  if (name && NAME.test(name)) await rm(join(DIR, name), { force: true }).catch(console.error);
}

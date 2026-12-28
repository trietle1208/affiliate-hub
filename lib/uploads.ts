import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const UPLOAD_DIR = join(process.cwd(), "data", "uploads");

/** Chỉ tên do app tự đặt: không có dấu `/`, nên không ra được ngoài thư mục ảnh. */
export const UPLOAD_NAME = /^[0-9a-f-]+\.(jpg|jpeg|png|webp)$/;

export const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function saveUpload(data: Uint8Array, ext: string) {
  const name = `${randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(join(UPLOAD_DIR, name), data);
  return name;
}

export async function deleteUpload(name: string | null) {
  if (name && UPLOAD_NAME.test(name)) await rm(join(UPLOAD_DIR, name), { force: true });
}

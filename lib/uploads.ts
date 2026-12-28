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

/** Đuôi file theo nội dung thật, vì kiểu file do trình duyệt gửi lên có thể sai. Không phải ảnh đã biết → null. */
export function imageExt(data: Uint8Array) {
  const head = Buffer.from(data.subarray(0, 12)).toString("latin1");
  if (head.startsWith("\xff\xd8\xff")) return "jpg";
  if (head.startsWith("\x89PNG\r\n\x1a\n")) return "png";
  if (head.startsWith("RIFF") && head.slice(8) === "WEBP") return "webp";
  return null;
}

export async function saveUpload(data: Uint8Array, ext: string) {
  const name = `${randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(join(UPLOAD_DIR, name), data);
  return name;
}

export async function deleteUpload(name: string | null) {
  if (name && UPLOAD_NAME.test(name)) await rm(join(UPLOAD_DIR, name), { force: true });
}

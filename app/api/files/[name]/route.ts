import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { IMAGE_TYPES, UPLOAD_DIR, UPLOAD_NAME } from "@/lib/uploads";

export async function GET(_req: Request, { params }: RouteContext<"/api/files/[name]">) {
  const { name } = await params;
  if (!UPLOAD_NAME.test(name)) return new Response("Tên file không hợp lệ", { status: 400 });
  try {
    const data = await readFile(join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": IMAGE_TYPES[extname(name).slice(1)],
        // Tên file là uuid, nội dung không bao giờ đổi
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Không có ảnh này", { status: 404 });
  }
}

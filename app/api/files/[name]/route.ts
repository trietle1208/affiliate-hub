import { readImage } from "@/lib/uploads";

export async function GET(_req: Request, ctx: RouteContext<"/api/files/[name]">) {
  const image = await readImage((await ctx.params).name);
  if (!image) return new Response("Không tìm thấy file", { status: 404 });
  return new Response(image.data, {
    headers: {
      "Content-Type": image.type,
      // Tên file là uuid, đổi ảnh là đổi tên, nên trình duyệt giữ mãi được
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

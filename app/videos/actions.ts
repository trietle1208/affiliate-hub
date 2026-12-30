"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/products/actions";
import { isMissingReference, sql } from "@/lib/db";
import { linkKind, type LinkKind } from "@/lib/links";
import { RELATED_KINDS, searchRelated, type RelatedItem, type RelatedKind } from "@/lib/related";
import {
  AnalysisInput,
  fieldErrors,
  ImageInput,
  LinkInput,
  MetricsInput,
  VideoDetails,
  type MetricsFormValues,
  type VideoFormValues,
} from "@/lib/schemas";
import { creatorFromUrl, downloadThumbnail, fetchOEmbed, normalizeTikTokUrl, resolveShortLink } from "@/lib/tiktok";
import { deleteUpload, imageExt, saveUpload } from "@/lib/uploads";
import { videoName } from "@/lib/videos";

const Id = z.uuid("Id video không hợp lệ");

/** Bảng của sản phẩm cũng hiện tên, lượt xem của video liên quan; trang Hook hiện tên video nguồn; ý tưởng hiện video tham khảo; Hôm nay hiện việc cần làm. */
function refresh() {
  revalidatePath("/");
  revalidatePath("/videos");
  revalidatePath("/products", "layout");
  revalidatePath("/hooks");
  revalidatePath("/ideas", "layout");
}

export type LinkInfo = {
  url: string;
  kind: LinkKind | "unknown";
  existing: { href: string; name: string } | null;
  title: string | null;
  creator_name: string | null;
  thumbnail_url: string | null;
};

/** Thêm nhanh: link này là gì, đã có trong app chưa, và TikTok cho biết gì về video. */
export async function lookupLink(input: string): Promise<LinkInfo | null> {
  const parsed = LinkInput.safeParse(input);
  if (!parsed.success) return null;
  const raw = parsed.data;
  const full = await resolveShortLink(raw);
  const { hostname, origin, pathname } = new URL(full);
  const shop = hostname === "shop.tiktok.com";
  const url = normalizeTikTokUrl(full) ?? (shop ? origin + pathname.replace(/\/+$/, "") : full);
  const kind = linkKind(url);

  const [[video], [product]] = await Promise.all([
    sql<{ id: string; title: string | null; creator_name: string | null }[]>`
      select id, title, creator_name from videos where video_url in (${url}, ${raw}) limit 1`,
    // Link sản phẩm nhập ở form đầy đủ có thể còn query tracking; chỉ link TikTok mới bỏ query khi so.
    sql<{ id: string; name: string }[]>`
      select id, name from products
      where product_url in (${url}, ${raw})
        ${kind === "product" ? sql`or rtrim(split_part(product_url, '?', 1), '/') = ${url}` : sql``}
      order by created_at limit 1`,
  ]);
  const existing = video
    ? { href: `/videos?id=${video.id}`, name: videoName(video) }
    : product
      ? { href: `/products?id=${product.id}`, name: product.name }
      : null;

  const meta = kind === "video" && !existing ? await fetchOEmbed(url) : null;
  return {
    url,
    kind,
    existing,
    title: meta?.title || null,
    creator_name: creatorFromUrl(url) ?? (meta?.author_name || null),
    thumbnail_url: meta?.thumbnail_url ?? null,
  };
}

/** Lưu ảnh dán hoặc chọn từ máy; không có ảnh thì `name` là null. */
async function storeImage(image: File | null): Promise<{ name: string | null } | { message: string }> {
  if (image === null) return { name: null };
  const r = ImageInput.safeParse(image);
  if (!r.success) return { message: r.error.issues[0].message };
  const data = new Uint8Array(await r.data.arrayBuffer());
  const ext = imageExt(data);
  return ext ? { name: await saveUpload(data, ext) } : { message: "File này không phải ảnh JPG, PNG hoặc WebP" };
}

export async function createVideo(
  link: string,
  input: VideoFormValues,
  image: File | null = null,
): Promise<ActionResult> {
  const linkOk = LinkInput.safeParse(link);
  if (!linkOk.success) return { ok: false, message: linkOk.error.issues[0].message };
  const p = VideoDetails.safeParse(input);
  if (!p.success) return { ok: false, message: "Dữ liệu chưa hợp lệ", errors: fieldErrors(p.error) };

  const url = normalizeTikTokUrl(linkOk.data) ?? linkOk.data;
  const duplicate: ActionResult = { ok: false, message: "Link này đã có trong mục Video" };
  const [existing] = await sql`select 1 from videos where video_url = ${url}`;
  if (existing) return duplicate;

  const stored = await storeImage(image);
  if ("message" in stored) return { ok: false, message: stored.message };

  // Ảnh người dùng dán được ưu tiên. Hỏi lại TikTok thay vì nhận link ảnh từ trình duyệt: server không tải địa chỉ do client đưa lên.
  const meta = !stored.name && linkKind(url) === "video" ? await fetchOEmbed(url) : null;
  const thumbnail_path = stored.name ?? (meta?.thumbnail_url ? await downloadThumbnail(meta.thumbnail_url) : null);

  try {
    const [row] = await sql<{ id: string }[]>`
      insert into videos ${sql({ ...p.data, video_url: url, thumbnail_path })}
      on conflict (video_url) do nothing returning id`;
    if (!row) {
      await deleteUpload(thumbnail_path);
      return duplicate;
    }
    refresh();
    return { ok: true, id: row.id };
  } catch (e) {
    await deleteUpload(thumbnail_path);
    throw e;
  }
}

/** `image` null là giữ ảnh đang có. */
export async function updateVideo(
  id: string,
  input: VideoFormValues,
  image: File | null = null,
): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  const p = VideoDetails.safeParse(input);
  if (!p.success) return { ok: false, message: "Dữ liệu chưa hợp lệ", errors: fieldErrors(p.error) };
  const stored = await storeImage(image);
  if ("message" in stored) return { ok: false, message: stored.message };

  let old: { thumbnail_path: string | null } | undefined;
  try {
    [old] = await sql<{ thumbnail_path: string | null }[]>`
      update videos v set ${sql(stored.name ? { ...p.data, thumbnail_path: stored.name } : p.data)}
      from (select id, thumbnail_path from videos where id = ${idOk.data} for update) old
      where v.id = old.id returning old.thumbnail_path`;
  } catch (e) {
    await deleteUpload(stored.name);
    throw e;
  }
  if (!old) {
    await deleteUpload(stored.name);
    return { ok: false, message: "Không tìm thấy video" };
  }
  if (stored.name) await deleteUpload(old.thumbnail_path);
  refresh();
  return { ok: true };
}

export async function deleteVideo(id: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  const [row] = await sql<{ thumbnail_path: string | null }[]>`
    delete from videos where id = ${idOk.data} returning thumbnail_path`;
  if (row) await deleteUpload(row.thumbnail_path);
  refresh();
  return { ok: true };
}

export async function saveVideoNotes(id: string, notes: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  const notesOk = VideoDetails.shape.notes.safeParse(notes);
  if (!idOk.success || !notesOk.success) return { ok: false, message: "Dữ liệu không hợp lệ" };
  const r = await sql`update videos set notes = ${notesOk.data} where id = ${idOk.data}`;
  if (r.count === 0) return { ok: false, message: "Không tìm thấy video" };
  refresh();
  return { ok: true };
}

/** Mỗi lần nhập là một snapshot mới, không sửa số cũ. */
export async function addVideoMetrics(id: string, input: MetricsFormValues): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: idOk.error.issues[0].message };
  const p = MetricsInput.safeParse(input);
  if (!p.success) return { ok: false, message: "Dữ liệu chưa hợp lệ", errors: fieldErrors(p.error) };
  try {
    await sql`insert into video_metrics ${sql({ ...p.data, video_id: idOk.data })}`;
  } catch (e) {
    if (isMissingReference(e)) return { ok: false, message: "Không tìm thấy video" };
    throw e;
  }
  refresh();
  return { ok: true };
}

/** Mỗi lần lưu là một bản phân tích mới, bản cũ vẫn xem lại được. */
export async function saveVideoAnalysis(input: AnalysisInput): Promise<ActionResult> {
  const p = AnalysisInput.safeParse(input);
  if (!p.success) return { ok: false, message: p.error.issues[0].message };
  const { video_id, transcript, ai_model, analysis } = p.data;
  const { hook_text, hook_type, selling_angle, ...result } = analysis;
  try {
    await sql`
      insert into video_analyses ${sql({ video_id, transcript, hook_text, hook_type, selling_angle, result: sql.json(result), ai_model })}`;
  } catch (e) {
    if (isMissingReference(e)) return { ok: false, message: "Không tìm thấy video" };
    throw e;
  }
  refresh();
  return { ok: true };
}

/** Tìm sản phẩm hoặc video để liên kết. */
export async function findRelated(kind: RelatedKind, q: string): Promise<RelatedItem[]> {
  const kindOk = z.enum(RELATED_KINDS).safeParse(kind);
  const qOk = z.string().trim().min(1).max(200).safeParse(q);
  return kindOk.success && qOk.success ? searchRelated(kindOk.data, qOk.data) : [];
}

const Link = z.object({ product_id: z.uuid(), video_id: z.uuid() });
type Link = z.infer<typeof Link>;

export async function linkProductVideo(link: Link): Promise<ActionResult> {
  const p = Link.safeParse(link);
  if (!p.success) return { ok: false, message: "Dữ liệu không hợp lệ" };
  try {
    const r = await sql`insert into product_videos ${sql(p.data)} on conflict do nothing`;
    refresh(); // trùng là do đã liên kết ở tab khác: cũng cần hiện lại danh sách
    return r.count ? { ok: true } : { ok: false, message: "Sản phẩm và video này đã được liên kết rồi" };
  } catch (e) {
    if (isMissingReference(e)) return { ok: false, message: "Sản phẩm hoặc video này đã bị xóa" };
    throw e;
  }
}

export async function unlinkProductVideo(link: Link): Promise<ActionResult> {
  const p = Link.safeParse(link);
  if (!p.success) return { ok: false, message: "Dữ liệu không hợp lệ" };
  await sql`delete from product_videos where product_id = ${p.data.product_id} and video_id = ${p.data.video_id}`;
  refresh();
  return { ok: true };
}

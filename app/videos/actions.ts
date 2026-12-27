"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult, CreateResult } from "@/app/products/actions";
import { sql } from "@/lib/db";
import { existsMessage, findByLink, type ExistingRecord } from "@/lib/links";
import { ImageInput, LinkInput, NewVideoInput, parseForm, VideoInput, type VideoFormValues } from "@/lib/schemas";
import { detectLink, resolveLink, videoFromLink, type LinkKind } from "@/lib/tiktok";
import { removeImage, saveImage } from "@/lib/uploads";

const Id = z.uuid();
const OptionalImage = ImageInput.nullable();

export type LinkInfo = { existing: ExistingRecord | null; kind: LinkKind | null; creator: string | null };

/** Thêm nhanh gọi khi người dùng vừa dán link: link đã có chưa, và link rút gọn thật ra là gì. */
export async function lookupLink(input: string): Promise<LinkInfo | null> {
  const p = LinkInput.safeParse(input);
  if (!p.success) return null;
  const link = await resolveLink(p.data);
  const kind = detectLink(link);
  return {
    existing: await findByLink(link),
    kind: kind === "unknown" ? null : kind,
    creator: videoFromLink(link)?.creator ?? null,
  };
}

export async function createVideo(
  input: VideoFormValues & { video_url: string },
  image: File | null,
): Promise<CreateResult> {
  const p = parseForm(NewVideoInput, input);
  if (!p.ok) return p;
  const img = OptionalImage.safeParse(image);
  if (!img.success) return { ok: false, message: img.error.issues[0].message };

  const video_url = await resolveLink(p.data.video_url);
  const existing = await findByLink(video_url);
  if (existing) return { ok: false, message: existsMessage(existing), existing };

  const data = {
    ...p.data,
    video_url,
    // Bấm lưu trước khi link rút gọn kịp đổi xong thì ô người đăng còn trống
    creator_name: p.data.creator_name ?? videoFromLink(video_url)?.creator ?? null,
    thumbnail_path: img.data && (await saveImage(img.data)),
  };
  const [row] = await sql<{ id: string }[]>`insert into videos ${sql(data)} returning id`;
  revalidatePath("/", "layout");
  return { ok: true, id: row.id };
}

/** `image` null = giữ ảnh cũ. */
export async function updateVideo(id: string, input: VideoFormValues, image: File | null): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: "Id video không hợp lệ" };
  const p = parseForm(VideoInput, input);
  if (!p.ok) return p;
  const img = OptionalImage.safeParse(image);
  if (!img.success) return { ok: false, message: img.error.issues[0].message };

  const thumbnail = img.data && (await saveImage(img.data));
  const data = thumbnail ? { ...p.data, thumbnail_path: thumbnail } : p.data;
  const [row] = await sql<{ thumbnail_path: string | null }[]>`
    with old as (select id, thumbnail_path from videos where id = ${idOk.data})
    update videos set ${sql(data)} from old where videos.id = old.id
    returning old.thumbnail_path`;
  if (!row) {
    await removeImage(thumbnail);
    return { ok: false, message: "Không tìm thấy video" };
  }
  if (thumbnail) await removeImage(row.thumbnail_path);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteVideo(id: string): Promise<ActionResult> {
  const idOk = Id.safeParse(id);
  if (!idOk.success) return { ok: false, message: "Id video không hợp lệ" };
  const [row] = await sql<{ thumbnail_path: string | null }[]>`
    delete from videos where id = ${idOk.data} returning thumbnail_path`;
  if (row) await removeImage(row.thumbnail_path);
  revalidatePath("/", "layout");
  return { ok: true };
}

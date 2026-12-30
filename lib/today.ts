/** Các việc ở màn Hôm nay (DESIGN_SPEC 5.1). `priority` nhỏ đứng trước, `open` là chữ trên nút đưa tới chỗ làm việc đó. */
export const TASKS = {
  post: { priority: 1, label: "Đăng video", open: "Mở ý tưởng", href: (id: string) => `/ideas/${id}` },
  film: { priority: 2, label: "Dựng video", open: "Mở kịch bản", href: (id: string) => `/ideas/${id}?tab=script` },
  script: { priority: 3, label: "Viết kịch bản", open: "Mở kịch bản", href: (id: string) => `/ideas/${id}?tab=script` },
  attach_product: { priority: 4, label: "Gắn sản phẩm", open: "Mở ý tưởng", href: (id: string) => `/ideas/${id}` },
  brief: { priority: 4, label: "Tạo Brief", open: "Mở Brief", href: (id: string) => `/ideas/${id}?tab=brief` },
  new_idea: { priority: 5, label: "Tạo ý tưởng", open: "Mở sản phẩm", href: (id: string) => `/products?id=${id}` },
  score: { priority: 6, label: "Chấm điểm", open: "Mở sản phẩm", href: (id: string) => `/products?id=${id}` },
  analyze: { priority: 7, label: "Phân tích", open: "Mở video", href: (id: string) => `/videos?id=${id}` },
};
export type TaskKind = keyof typeof TASKS;
export const TASK_KINDS = Object.keys(TASKS) as TaskKind[];

export type Suggestion = { task: TaskKind; target_id: string; name: string };
export type Pin = Suggestion & { id: string; pinned_on: string; done: boolean };

/** Ưu tiên cao trước; cùng mức thì việc chờ lâu hơn đứng trước. */
export function rankTasks<T extends { task: TaskKind; since: Date }>(tasks: T[]): T[] {
  return tasks.toSorted((a, b) => TASKS[a.task].priority - TASKS[b.task].priority || +a.since - +b.since);
}

/** Ngày theo giờ của máy, dạng 2026-12-30. */
export function localDay(date: Date) {
  return new Intl.DateTimeFormat("sv-SE").format(date);
}

/** Nhãn của việc chuyển từ hôm trước sang, null nếu ghim trong hôm nay. */
export function carriedLabel(pinnedOn: string, today: string) {
  const days = Math.round((Date.parse(today) - Date.parse(pinnedOn)) / 86_400_000);
  if (days < 1) return null;
  return days === 1 ? "Từ hôm qua" : `${days} ngày`;
}

import { toast } from "sonner";

/** Copy và báo kết quả. `done` là câu báo khi copy được. */
export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error("Không copy được. Bôi đen chữ rồi bấm Ctrl C");
  }
}

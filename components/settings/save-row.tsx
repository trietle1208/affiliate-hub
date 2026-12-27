import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Nút lưu cuối mỗi phần ở Cài đặt. Trang có nhiều phần lưu riêng nên dùng nút viền. */
export function SaveRow({ label, dirty, saving }: { label: string; dirty: boolean; saving: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" variant="outline" disabled={!dirty || saving}>
        {saving && <Loader2Icon className="animate-spin" aria-hidden />}
        {saving ? "Đang lưu" : label}
      </Button>
      {dirty && !saving && <span className="text-xs text-muted-foreground">Có thay đổi chưa lưu</span>}
    </div>
  );
}

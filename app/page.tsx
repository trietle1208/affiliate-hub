import { CalendarCheckIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function TodayPage() {
  return (
    <>
      <PageHeader title="Hôm nay" />
      <EmptyState icon={CalendarCheckIcon} title="Trang này chưa làm xong" description="Việc đã ghim và đề xuất sẽ hiện ở đây. Hiện bạn dùng được mục Sản phẩm." />
    </>
  );
}

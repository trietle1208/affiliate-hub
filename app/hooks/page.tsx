import { QuoteIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function HooksPage() {
  return (
    <>
      <PageHeader title="Hook" />
      <EmptyState icon={QuoteIcon} title="Trang này chưa làm xong" description="Các câu Hook đã lưu sẽ nằm ở đây." />
    </>
  );
}

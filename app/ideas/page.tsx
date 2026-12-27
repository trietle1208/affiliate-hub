import { LightbulbIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function IdeasPage() {
  return (
    <>
      <PageHeader title="Ý tưởng" />
      <EmptyState icon={LightbulbIcon} title="Trang này chưa làm xong" description="Ý tưởng, Brief và kịch bản sẽ nằm ở đây." />
    </>
  );
}

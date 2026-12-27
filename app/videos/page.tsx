import { VideoIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function VideosPage() {
  return (
    <>
      <PageHeader title="Video" />
      <EmptyState icon={VideoIcon} title="Trang này chưa làm xong" description="Video tham khảo và phần phân tích sẽ nằm ở đây." />
    </>
  );
}

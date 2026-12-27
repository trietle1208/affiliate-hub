import Link from "next/link";
import { SearchXIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <PageHeader title="Không tìm thấy trang" />
      <EmptyState icon={SearchXIcon} title="Trang này không có" description="Đường dẫn không tồn tại hoặc nội dung đã bị xóa.">
        <Link href="/" className={buttonVariants()}>
          Về Hôm nay
        </Link>
      </EmptyState>
    </>
  );
}

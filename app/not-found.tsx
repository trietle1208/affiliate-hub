import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <PageHeader
        title="Không tìm thấy trang"
        description="Đường dẫn này không tồn tại hoặc đã bị xóa."
      />
      <Link href="/" className={buttonVariants()}>
        Về Dashboard
      </Link>
    </>
  );
}

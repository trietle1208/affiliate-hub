"use client";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  console.error(error);
  return (
    <>
      <PageHeader
        title="Có lỗi xảy ra"
        description="Không tải được trang này. Thử lại, hoặc quay về Dashboard nếu lỗi vẫn còn."
      />
      <Button onClick={() => retry()}>Thử lại</Button>
    </>
  );
}

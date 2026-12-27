"use client";

import { CircleAlertIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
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
      <PageHeader title="Có lỗi xảy ra" />
      <EmptyState
        icon={CircleAlertIcon}
        title="Không tải được trang này"
        description="Kiểm tra database đang chạy rồi thử lại."
      >
        <Button onClick={() => retry()}>Thử lại</Button>
      </EmptyState>
    </>
  );
}

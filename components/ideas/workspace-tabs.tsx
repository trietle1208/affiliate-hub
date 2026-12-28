"use client";

import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { FileTextIcon } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { nextStep, type IdeaRow } from "@/lib/ideas";
import { NextStepButton } from "./idea-actions";

const useTab = () => (useSearchParams().get("tab") === "script" ? "script" : "brief");

/** Nút chính ở góc phải. Đang ở đúng tab mà nút đưa tới thì ẩn, việc cần làm nằm ngay trong tab. */
export function WorkspaceNextStep({ idea }: { idea: IdeaRow }) {
  const tab = useTab();
  if (!idea.dropped && nextStep(idea)?.to === tab) return null;
  return <NextStepButton idea={idea} inWorkspace />;
}

/** Tab Brief và Kịch bản, tab đang mở nằm trên URL. */
export function WorkspaceTabs({ brief }: { brief: ReactNode }) {
  return (
    <Tabs
      value={useTab()}
      onValueChange={(v) => window.history.replaceState(null, "", `?tab=${v}`)}
      className="min-h-0 min-w-0 flex-1 bg-card"
    >
      <TabsList className="shrink-0 border-b px-6">
        <TabsTrigger value="brief">Brief</TabsTrigger>
        <TabsTrigger value="script">Kịch bản</TabsTrigger>
      </TabsList>
      <TabsContent value="brief" keepMounted className="relative min-h-0 overflow-y-auto">
        {brief}
      </TabsContent>
      <TabsContent value="script" className="min-h-0 overflow-y-auto">
        <EmptyState
          icon={FileTextIcon}
          title="Phần viết kịch bản chưa làm xong"
          description="Kịch bản viết ở nơi khác thì dán vào Ghi chú. Dựng video xong thì chọn Đã dựng ở menu Chuyển giai đoạn."
        />
      </TabsContent>
    </Tabs>
  );
}

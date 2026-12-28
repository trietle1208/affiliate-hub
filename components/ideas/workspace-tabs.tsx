"use client";

import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { nextStep, type IdeaRow } from "@/lib/ideas";
import type { ScriptVersion } from "@/lib/schemas";
import { NextStepButton } from "./idea-actions";
import { LockScriptButton } from "./script-tab";

const useTab = () => (useSearchParams().get("tab") === "script" ? "script" : "brief");

/**
 * Nút chính ở góc phải. Đang ở đúng tab mà nút đưa tới thì ẩn, việc cần làm nằm ngay trong tab;
 * riêng tab Kịch bản thì thay bằng Chốt kịch bản.
 */
export function WorkspaceNextStep({ idea, script }: { idea: IdeaRow; script: ScriptVersion | null }) {
  const tab = useTab();
  if (!idea.dropped && nextStep(idea)?.to === tab)
    return tab === "script" ? <LockScriptButton idea={{ id: idea.id, title: idea.title, saved: script }} /> : null;
  return <NextStepButton idea={idea} inWorkspace />;
}

/** Tab Brief và Kịch bản, tab đang mở nằm trên URL. */
export function WorkspaceTabs({ brief, script }: { brief: ReactNode; script: ReactNode }) {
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
      <TabsContent value="script" className="relative min-h-0 overflow-y-auto">
        {script}
      </TabsContent>
    </Tabs>
  );
}

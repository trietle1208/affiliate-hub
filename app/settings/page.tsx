import { Suspense, type ReactNode } from "react";
import { PageHeader } from "@/components/page-header";
import { AiSettingsForm } from "@/components/settings/ai-settings-form";
import { CriteriaForm } from "@/components/settings/criteria-form";
import { ThemePicker } from "@/components/theme-picker";
import { Skeleton } from "@/components/ui/skeleton";
import { getCriteria } from "@/lib/criteria";
import { sql } from "@/lib/db";
import { AiSettings } from "@/lib/schemas";

function Section({ id, title, note, children }: { id: string; title: string; note: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-[220px_minmax(0,1fr)] gap-8 border-b px-6 py-5">
      <div>
        <h2 id={id} className="text-base leading-5 font-semibold">{title}</h2>
        <p className="mt-1 text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  );
}

function FormSkeleton({ rows }: { rows: number }) {
  return (
    <div role="status" aria-label="Đang tải cài đặt" className="grid max-w-[720px] gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-7" />
      ))}
    </div>
  );
}

async function Criteria() {
  const criteria = await getCriteria();
  if (criteria.length === 0) {
    return <p className="text-muted-foreground">Chưa có tiêu chí nào. Chạy npm run db:seed để thêm 7 tiêu chí mặc định.</p>;
  }
  return <CriteriaForm initial={criteria.map((c) => ({ ...c, weight: String(c.weight) }))} />;
}

async function Ai() {
  const [row] = await sql<{ ai: unknown }[]>`select ai from app_settings`;
  return <AiSettingsForm initial={AiSettings.parse(row?.ai ?? {})} />;
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Cài đặt" />
      <div className="flex-1 bg-card">
        <Section
          id="scoring"
          title="Chấm điểm"
          note="Sửa ở đây không làm đổi điểm đã lưu. Đảo ngược: chấm càng cao, điểm càng thấp."
        >
          <Suspense fallback={<FormSkeleton rows={8} />}>
            <Criteria />
          </Suspense>
        </Section>
        <Section id="ai" title="Thiết lập AI" note="Dùng khi AI viết Brief và kịch bản.">
          <Suspense fallback={<FormSkeleton rows={6} />}>
            <Ai />
          </Suspense>
        </Section>
        <Section id="appearance" title="Giao diện" note="Lưu trên máy này.">
          <ThemePicker />
        </Section>
      </div>
    </>
  );
}

import { PageHeader } from "@/components/page-header";
import { ThemePicker } from "@/components/theme-picker";

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Cài đặt" />
      <div className="flex-1 bg-card">
        <section aria-labelledby="appearance" className="grid grid-cols-[220px_minmax(0,1fr)] gap-8 border-b px-6 py-5">
          <div>
            <h2 id="appearance" className="text-base leading-5 font-semibold">Giao diện</h2>
            <p className="mt-1 text-muted-foreground">Lưu trên máy này.</p>
          </div>
          <ThemePicker />
        </section>
      </div>
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { SearchIcon } from "lucide-react";
import { searchAll, type SearchGroup, type SearchItem } from "@/app/actions";
import { MAIN } from "@/components/sidebar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { searchShortcut } from "@/lib/shortcuts";

const PAGES: SearchItem[] = [...MAIN, { href: "/settings", label: "Cài đặt" }].map(({ href, label }) => ({
  key: href,
  name: label,
  note: null,
  href,
}));

const lower = (s: string) => s.toLocaleLowerCase("vi");

function Search({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ q: string; groups: SearchGroup[] | null } | null>(null); // groups null = tìm lỗi
  const q = text.trim();

  useEffect(() => {
    if (!q) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const groups = await searchAll(q).catch(() => null);
      if (!stale) setFound({ q, groups });
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q]);

  // Kết quả của từ cũ thì không hiện: Enter ngay lúc đó sẽ mở nhầm mục.
  const ready = q !== "" && found?.q === q;
  const pages = PAGES.filter((p) => lower(p.name).includes(lower(q)));
  const groups = [
    ...(ready ? (found.groups ?? []) : []),
    ...(pages.length > 0 ? [{ label: "Chuyển trang", items: pages }] : []),
  ];

  return (
    <Autocomplete.Root
      inline
      open
      mode="none"
      autoHighlight="always"
      items={groups}
      itemToStringValue={(item: SearchItem) => item.name}
      value={text}
      onValueChange={(value, { reason }) => {
        if (reason !== "item-press") setText(value);
      }}
    >
      <div className="flex h-12 items-center gap-2.5 border-b px-4">
        <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <Autocomplete.Input
          aria-label="Tìm hoặc chuyển trang"
          placeholder="Tìm sản phẩm, video, ý tưởng, Hook hoặc chuyển trang"
          maxLength={200}
          className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div aria-busy={q !== "" && !ready} className="h-[360px] overflow-y-auto p-1">
        <div role="status">
          {q !== "" && !ready && (
            <div aria-label="Đang tìm" className="grid gap-3 px-3 py-2.5">
              <Skeleton className="w-2/3" />
              <Skeleton className="w-1/2" />
            </div>
          )}
          {ready && found.groups === null && (
            <p className="px-3 py-2 text-tone-danger-fg">Không tìm được. Sửa từ đang tìm để thử lại.</p>
          )}
          {ready && found.groups?.length === 0 && (
            <p className="px-3 py-2 text-muted-foreground">Không có sản phẩm, video, ý tưởng hay Hook nào khớp “{q}”.</p>
          )}
        </div>
        <Autocomplete.List>
          {(group: SearchGroup) => (
            <Autocomplete.Group key={group.label} items={group.items}>
              <Autocomplete.GroupLabel className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">
                {group.label}
              </Autocomplete.GroupLabel>
              <Autocomplete.Collection>
                {(item: SearchItem) => (
                  <Autocomplete.Item
                    key={item.key}
                    value={item}
                    onClick={() => {
                      onClose();
                      router.push(item.href);
                    }}
                    className="flex h-8 cursor-pointer items-center gap-2.5 rounded-md px-3 outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                  >
                    <span className="min-w-0 truncate font-medium">{item.name}</span>
                    {item.note && <span className="ml-auto max-w-40 shrink-0 truncate text-xs text-muted-foreground">{item.note}</span>}
                  </Autocomplete.Item>
                )}
              </Autocomplete.Collection>
            </Autocomplete.Group>
          )}
        </Autocomplete.List>
      </div>
    </Autocomplete.Root>
  );
}

/** Ô tìm ở đầu trang, mở được bằng Ctrl K. Mỗi trang có đúng một nút này. */
export function SearchButton({ iconOnly = false }: { iconOnly?: boolean }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (searchShortcut(e)) setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      {iconOnly ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Tìm"
          aria-keyshortcuts="Control+K"
          title="Tìm (Ctrl K)"
          onClick={() => setOpen(true)}
        >
          <SearchIcon />
        </Button>
      ) : (
        <Button
          variant="outline"
          className="w-[180px] justify-between px-2.5 text-muted-foreground"
          aria-keyshortcuts="Control+K"
          onClick={() => setOpen(true)}
        >
          <span className="flex items-center gap-2">
            <SearchIcon /> Tìm
          </span>
          <kbd className="font-sans text-xs font-medium">Ctrl K</kbd>
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
          <DialogTitle className="sr-only">Tìm nhanh</DialogTitle>
          <Search onClose={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

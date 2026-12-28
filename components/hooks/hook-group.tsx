"use client";

import { useState, type ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** Một nhóm dòng trong bảng, bấm đầu nhóm để thu gọn. */
export function HookGroup({
  label,
  count,
  columns,
  children,
}: {
  label: string;
  count: number;
  columns: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <TableBody>
      <TableRow className="bg-muted">
        <TableCell colSpan={columns} className="h-9 p-0 first:pl-0 last:pr-0">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="flex h-9 w-full items-center gap-2 px-6 text-left font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            <ChevronDownIcon
              aria-hidden
              className={cn("size-4 text-muted-foreground transition-transform duration-150", !open && "-rotate-90")}
            />
            {label}
            <span className="font-normal text-muted-foreground tabular-nums">{count}</span>
          </button>
        </TableCell>
      </TableRow>
      {open && children}
    </TableBody>
  );
}

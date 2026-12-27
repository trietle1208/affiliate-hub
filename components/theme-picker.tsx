"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { CheckIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Sáng" },
  { value: "dark", label: "Tối" },
  { value: "system", label: "Theo hệ thống" },
];

const noop = () => () => {};

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  // Server không biết lựa chọn trong localStorage, nên chỉ đánh dấu sau khi hydrate.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);

  return (
    <fieldset className="flex gap-2">
      <legend className="sr-only">Giao diện</legend>
      {OPTIONS.map(({ value, label }) => (
        <label
          key={value}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "cursor-pointer has-checked:border-ring has-checked:bg-accent has-checked:font-semibold has-checked:text-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
          )}
        >
          <input
            type="radio"
            name="theme"
            value={value}
            checked={hydrated && theme === value}
            onChange={() => setTheme(value)}
            className="peer sr-only"
          />
          <CheckIcon className="hidden peer-checked:block" aria-hidden />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

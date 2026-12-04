"use client";

import { Check } from "lucide-react";
import { cn } from "@/frontend/lib/utils";

export function EndorsementTagPicker({
  options,
  selected,
  onChange,
}: {
  options: readonly string[];
  selected: string[];
  onChange: (tags: string[]) => void;
}) {
  function toggle(tag: string) {
    onChange(selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag]);
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((tag) => {
        const active = selected.includes(tag);
        return (
          <button
            key={tag}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(tag)}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 text-[13px] font-medium transition-colors",
              active
                ? "border-[#09090b] bg-[#09090b] text-white"
                : "border-[#e5e7eb] bg-[#f3f4f6] text-[#374151] hover:border-[#d1d5db]"
            )}
          >
            {active ? <Check className="h-3.5 w-3.5" /> : null}
            {tag}
          </button>
        );
      })}
    </div>
  );
}

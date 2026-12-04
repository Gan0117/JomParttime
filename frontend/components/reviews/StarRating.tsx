"use client";

import { Star } from "lucide-react";
import { cn } from "@/frontend/lib/utils";

const LABELS = ["Very Poor", "Poor", "Average", "Good", "Excellent"];

/** Interactive when `onChange` is given; otherwise read-only display. */
export function StarRating({
  value,
  onChange,
  size = "md",
}: {
  value: number;
  onChange?: (value: number) => void;
  size?: "sm" | "md";
}) {
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-8 w-8";

  if (!onChange) {
    return (
      <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(iconClass, star <= value ? "fill-[#f59e0b] text-[#f59e0b]" : "text-[#d1d5db]")}
          />
        ))}
      </span>
    );
  }

  return (
    <div>
      <div role="radiogroup" aria-label="Rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? "s" : ""} — ${LABELS[star - 1]}`}
            onClick={() => onChange(star)}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-[#fef3c7]"
          >
            <Star className={cn(iconClass, star <= value ? "fill-[#f59e0b] text-[#f59e0b]" : "text-[#d1d5db]")} />
          </button>
        ))}
      </div>
      <p className="mt-1 h-5 text-sm text-[#6b7280]">{value ? LABELS[value - 1] : "Tap to rate"}</p>
    </div>
  );
}

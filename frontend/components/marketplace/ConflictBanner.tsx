import { AlertTriangle, Clock } from "lucide-react";
import { formatMytDate, formatMytTimeRange } from "@/frontend/components/marketplace/format";
import type { CalendarConflictItem } from "@/shared/validations/calendar";

const SOURCE_LABEL: Record<string, string> = {
  MARKETPLACE: "Marketplace",
  EXTERNAL_CHAT: "External Chat",
};

/** DESIGN.md Conflict Warning Callout — informative, never punitive. */
export function ConflictBanner({
  conflicts,
  bufferWarnings = [],
  title = "This shift overlaps with your calendar",
}: {
  conflicts: CalendarConflictItem[];
  bufferWarnings?: CalendarConflictItem[];
  title?: string;
}) {
  if (!conflicts.length && !bufferWarnings.length) return null;

  return (
    <div className="space-y-3">
      {conflicts.length ? (
        <div className="rounded-xl border border-[#fecaca] bg-[#fee2e2] p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#b91c1c]">
            <AlertTriangle className="h-4 w-4" />
            {title}
          </p>
          <ul className="mt-2 space-y-1.5">
            {conflicts.map((item) => (
              <li key={item.id} className="text-[13px] text-[#7f1d1d]">
                <span className="font-medium">{item.title}</span> · {formatMytDate(item.startAt)} ·{" "}
                <span className="tabular-nums">{formatMytTimeRange(item.startAt, item.endAt)}</span>
                {item.venue ? ` · ${item.venue}` : ""} · {SOURCE_LABEL[item.source] ?? item.source}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {bufferWarnings.length ? (
        <div className="rounded-xl border border-[#fde68a] bg-[#fef3c7] p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#b45309]">
            <Clock className="h-4 w-4" />
            Less than 1 hour between shifts
          </p>
          <ul className="mt-2 space-y-1">
            {bufferWarnings.map((item) => (
              <li key={item.id} className="text-[13px] text-[#78350f]">
                {item.title} · <span className="tabular-nums">{formatMytTimeRange(item.startAt, item.endAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

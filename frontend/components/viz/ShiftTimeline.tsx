"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { positionInRange } from "@/shared/lib/viz-math";
import { formatMytDate, formatMytTimeRange } from "@/frontend/components/marketplace/format";
import { cn } from "@/frontend/lib/utils";

export interface TimelineItem {
  id: string;
  title: string;
  subtitle?: string | null;
  startAt: string;
  endAt: string;
  kind: "confirmed" | "external" | "conflict" | "pending";
  href?: string;
}

const KIND_STYLE: Record<TimelineItem["kind"], { bar: string; label: string; dot: string }> = {
  confirmed: { bar: "bg-[#1d4ed8]", label: "Marketplace shift", dot: "bg-[#1d4ed8]" },
  external: { bar: "bg-[#09090b]", label: "External (bot)", dot: "bg-[#09090b]" },
  conflict: { bar: "bg-[#dc2626]", label: "Overlaps another shift", dot: "bg-[#dc2626]" },
  pending: {
    bar: "bg-[repeating-linear-gradient(135deg,#d97706_0_4px,#fef3c7_4px_8px)]",
    label: "Applied · awaiting decision",
    dot: "bg-[#d97706]",
  },
};

const DAY = 24 * 60 * 60 * 1000;

/** Places overlapping items on separate lanes so nothing hides behind anything else. */
function assignLanes(items: TimelineItem[]) {
  const lanes: number[] = [];
  return [...items]
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .map((item) => {
      const start = Date.parse(item.startAt);
      const end = Date.parse(item.endAt);
      let lane = lanes.findIndex((laneEnd) => laneEnd <= start);
      if (lane === -1) {
        lane = lanes.length;
        lanes.push(end);
      } else {
        lanes[lane] = end;
      }
      return { item, lane };
    });
}

/**
 * Two-week schedule axis (MouManTAI timeline pattern): day ticks, a "now" marker,
 * one lane per overlap, hover for detail and click for a pinned detail card.
 */
export function ShiftTimeline({
  items,
  startIso,
  nowIso,
  days = 14,
}: {
  items: TimelineItem[];
  startIso: string;
  /** Server-provided clock so the "Now" marker renders identically on server and client. */
  nowIso: string;
  days?: number;
}) {
  const start = Date.parse(startIso);
  const end = start + days * DAY;
  const now = Date.parse(nowIso);
  const placed = useMemo(
    () => assignLanes(items.filter((item) => Date.parse(item.endAt) > start && Date.parse(item.startAt) < end)),
    [items, start, end]
  );
  const laneCount = Math.max(1, ...placed.map((p) => p.lane + 1));
  const [selected, setSelected] = useState<TimelineItem | null>(null);
  const [hover, setHover] = useState<TimelineItem | null>(null);
  const kinds = [...new Set(placed.map((p) => p.item.kind))];
  // Hover/focus previews a shift; click pins it. Details live under the chart so nothing is clipped by the scroll area.
  const shown = hover ?? selected;
  const nowPos = positionInRange(now, start, end);
  const LANE = 28;

  return (
    <div>
      <div className="overflow-x-auto overflow-y-hidden pb-1">
        <div className="relative min-w-[640px] pt-7" style={{ height: 28 + laneCount * LANE + 30 }}>
          {Array.from({ length: days + 1 }, (_, i) => {
            const t = start + i * DAY;
            const date = new Date(t);
            const weekend = [0, 6].includes(new Date(t + 8 * 3600 * 1000).getUTCDay());
            return (
              <div key={i} className="absolute top-7 bottom-7" style={{ left: i === days ? "calc(100% - 1px)" : `${(i / days) * 100}%` }}>
                <div className={cn("h-full border-l", i % 7 === 0 ? "border-[#e5e7eb]" : "border-dashed border-[#f3f4f6]")} />
                {i < days ? (
                  <span
                    className={cn(
                      "absolute bottom-[-22px] left-1 whitespace-nowrap text-[10.5px] tabular-nums",
                      weekend ? "font-semibold text-[#374151]" : "text-[#9ca3af]"
                    )}
                  >
                    {date.toLocaleDateString("en-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "short", day: "numeric" })}
                  </span>
                ) : null}
              </div>
            );
          })}

          {now >= start && now <= end ? (
            <div className="pointer-events-none absolute top-2 bottom-7 z-[1]" style={{ left: `${nowPos * 100}%` }}>
              <div className="h-full border-l-2 border-[#1d4ed8]" />
              <span
                className={cn(
                  "absolute top-0 rounded-full bg-[#1d4ed8] px-1.5 text-[9.5px] font-bold uppercase leading-4 tracking-wide text-white",
                  nowPos < 0.04 ? "left-0" : nowPos > 0.96 ? "right-0" : "-translate-x-1/2"
                )}
              >
                Now
              </span>
            </div>
          ) : null}

          {placed.map(({ item, lane }) => {
            const left = positionInRange(Date.parse(item.startAt), start, end);
            const right = positionInRange(Date.parse(item.endAt), start, end);
            const style = KIND_STYLE[item.kind];
            const isSelected = selected?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(isSelected ? null : item)}
                onMouseEnter={() => setHover(item)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(item)}
                onBlur={() => setHover(null)}
                aria-pressed={isSelected}
                aria-label={`${item.title}, ${formatMytDate(item.startAt)} ${formatMytTimeRange(item.startAt, item.endAt)}, ${style.label}`}
                title={item.title}
                className={cn(
                  "absolute z-[2] h-5 min-w-[16px] cursor-pointer rounded-[4px] ring-2 ring-white transition-transform hover:scale-y-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]",
                  style.bar,
                  isSelected && "outline-2 outline-offset-2 outline-[#1d4ed8]"
                )}
                style={{
                  // Keep short shifts at the far edge fully inside the axis.
                  left: `min(${left * 100}%, calc(100% - 16px))`,
                  width: `${Math.max(right - left, 0.006) * 100}%`,
                  maxWidth: `${(1 - left) * 100}%`,
                  top: 28 + lane * LANE + 4,
                }}
              />
            );
          })}
        </div>
      </div>

      <p className="mt-6 text-[11.5px] text-[#9ca3af] sm:hidden">Swipe the strip to see all {days} days.</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#6b7280] sm:mt-7">
        {(kinds.length ? kinds : (["confirmed"] as const)).map((kind) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2.5 w-4 rounded-[3px]", KIND_STYLE[kind].bar)} aria-hidden />
            {KIND_STYLE[kind].label}
          </span>
        ))}
      </div>

      <div
        aria-live="polite"
        className={cn(
          "mt-3 flex min-h-[64px] flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border p-3.5 transition-colors",
          shown ? "border-[#e5e7eb] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)]" : "border-dashed border-[#e5e7eb] bg-[#fafafa]"
        )}
      >
        {shown ? (
          <>
            <div className="flex min-w-[200px] flex-1 items-start gap-3">
            <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", KIND_STYLE[shown.kind].dot)} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 break-words text-sm font-semibold text-[#111827]" title={shown.title}>{shown.title}</p>
              <p className="text-[13px] tabular-nums text-[#6b7280]">
                {formatMytDate(shown.startAt)} · {formatMytTimeRange(shown.startAt, shown.endAt)}
                {shown.subtitle ? ` · ${shown.subtitle}` : ""}
              </p>
              <p className="text-[12px] text-[#9ca3af]">
                {KIND_STYLE[shown.kind].label}
                {selected?.id === shown.id ? " · pinned" : " · click to pin"}
              </p>
            </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1">
            {shown.href ? (
              <Link href={shown.href} className="inline-flex min-h-[44px] shrink-0 items-center rounded-full border border-[#e5e7eb] px-4 text-sm font-semibold text-[#1d4ed8] hover:border-[#1d4ed8]">
                Open
              </Link>
            ) : null}
            {selected?.id === shown.id ? (
              <button type="button" onClick={() => setSelected(null)} aria-label="Unpin shift details" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-[#f3f4f6]">
                <X className="h-4 w-4 text-[#6b7280]" />
              </button>
            ) : null}
            </div>
          </>
        ) : (
          <p className="text-[13px] text-[#9ca3af]">
            {placed.length ? "Hover or tap a shift bar to see its details." : "No shifts in the next two weeks."}
          </p>
        )}
      </div>
    </div>
  );
}

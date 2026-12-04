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
  const [hover, setHover] = useState<string | null>(null);
  const kinds = [...new Set(placed.map((p) => p.item.kind))];

  return (
    <div>
      <div className="overflow-x-auto">
        <div className="relative min-w-[560px] pt-6" style={{ height: 24 + laneCount * 26 + 28 }}>
          {Array.from({ length: days + 1 }, (_, i) => {
            const t = start + i * DAY;
            const date = new Date(t);
            const weekend = [0, 6].includes(new Date(t + 8 * 3600 * 1000).getUTCDay());
            return (
              <div key={i} className="absolute top-6 bottom-6" style={{ left: `${(i / days) * 100}%` }}>
                <div className={cn("h-full border-l", i % 7 === 0 ? "border-[#e5e7eb]" : "border-dashed border-[#f3f4f6]")} />
                {i < days ? (
                  <span
                    className={cn(
                      "absolute bottom-[-20px] left-1 whitespace-nowrap text-[10px] tabular-nums",
                      weekend ? "text-[#6b7280]" : "text-[#9ca3af]"
                    )}
                  >
                    {date.toLocaleDateString("en-MY", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", weekday: "narrow" })}
                  </span>
                ) : null}
              </div>
            );
          })}

          {now >= start && now <= end ? (
            <div className="absolute top-2 bottom-6 z-[1]" style={{ left: `${positionInRange(now, start, end) * 100}%` }}>
              <div className="h-full border-l-2 border-[#1d4ed8]" />
              <span className="absolute -top-0.5 -translate-x-1/2 rounded-full bg-[#1d4ed8] px-1.5 text-[9.5px] font-bold uppercase tracking-wide text-white">
                Now
              </span>
            </div>
          ) : null}

          {placed.map(({ item, lane }) => {
            const left = positionInRange(Date.parse(item.startAt), start, end);
            const right = positionInRange(Date.parse(item.endAt), start, end);
            const style = KIND_STYLE[item.kind];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                onMouseEnter={() => setHover(item.id)}
                onMouseLeave={() => setHover(null)}
                aria-label={`${item.title}, ${formatMytDate(item.startAt)} ${formatMytTimeRange(item.startAt, item.endAt)}, ${style.label}`}
                className={cn(
                  "absolute z-[2] h-[18px] min-w-[10px] rounded-[4px] ring-2 ring-white transition-transform hover:scale-y-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]",
                  style.bar,
                  selected?.id === item.id && "outline-2 outline-offset-2 outline-[#1d4ed8]"
                )}
                style={{ left: `${left * 100}%`, width: `${Math.max(right - left, 0.006) * 100}%`, top: 24 + lane * 26 + 4 }}
              >
                {hover === item.id ? (
                  <span className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-left text-[12px] whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <span className="block font-semibold text-[#111827]">{item.title}</span>
                    <span className="block tabular-nums text-[#6b7280]">
                      {formatMytDate(item.startAt)} · {formatMytTimeRange(item.startAt, item.endAt)}
                    </span>
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#6b7280]">
        {(kinds.length ? kinds : (["confirmed"] as const)).map((kind) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2.5 w-4 rounded-[3px]", KIND_STYLE[kind].bar)} aria-hidden />
            {KIND_STYLE[kind].label}
          </span>
        ))}
        <span className="ml-auto text-[#9ca3af]">Click a shift for details</span>
      </div>

      {selected ? (
        <div className="mt-3 flex items-start gap-3 rounded-xl border border-[#e5e7eb] bg-white p-3.5 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
          <span className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", KIND_STYLE[selected.kind].dot)} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#111827]">{selected.title}</p>
            <p className="text-[13px] tabular-nums text-[#6b7280]">
              {formatMytDate(selected.startAt)} · {formatMytTimeRange(selected.startAt, selected.endAt)}
              {selected.subtitle ? ` · ${selected.subtitle}` : ""}
            </p>
            <p className="text-[12px] text-[#9ca3af]">{KIND_STYLE[selected.kind].label}</p>
          </div>
          {selected.href ? (
            <Link href={selected.href} className="text-sm font-semibold text-[#1d4ed8] hover:underline">
              Open
            </Link>
          ) : null}
          <button type="button" onClick={() => setSelected(null)} aria-label="Close details" className="grid h-8 w-8 place-items-center rounded-full hover:bg-[#f3f4f6]">
            <X className="h-4 w-4 text-[#6b7280]" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

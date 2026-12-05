"use client";

import { useState } from "react";
import { VIZ } from "@/frontend/components/viz/tokens";

export interface ColumnDatum {
  key: string;
  label: string;
  value: number;
  /** Tooltip detail line, e.g. "3 verified shifts". */
  detail?: string;
}

/**
 * Single-series column chart: ≤24px bars with 4px rounded tops on one baseline,
 * recessive grid, hover/focus tooltip, and only the peak value direct-labelled.
 */
function formatValue(value: number, unit: string): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}${unit}`;
}

export function ColumnChart({
  data,
  unit = "",
  height = 160,
  ariaLabel,
  showEveryLabel = true,
}: {
  data: ColumnDatum[];
  /** Suffix after each value, e.g. "h". Must be serializable: this is a client component fed by server pages. */
  unit?: string;
  height?: number;
  ariaLabel: string;
  showEveryLabel?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const rawMax = max <= 0 ? 1 : niceCeil(max);
  // Count data gets an even ceiling so the half-way gridline is a whole number.
  const countData = data.every((d) => Number.isInteger(d.value));
  const niceMax = countData ? Math.max(2, rawMax + (rawMax % 2)) : rawMax;
  const peak = max > 0 ? data.findIndex((d) => d.value === max) : -1;
  const W = 100 / data.length;

  return (
    <div className="relative">
      <div className="relative" style={{ height }} role="img" aria-label={ariaLabel}>
        {[0, 0.5, 1].map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-dashed" style={{ bottom: `${t * 100}%`, borderColor: t === 0 ? VIZ.grid : "#f3f4f6" }}>
            {t > 0 ? (
              <span className="absolute -top-2 right-0 bg-white pl-1 text-[10px] tabular-nums text-[#6b7280]">{formatValue(niceMax * t, unit)}</span>
            ) : null}
          </div>
        ))}
        <div className="absolute inset-0 flex items-end pr-8">
          {data.map((d, i) => {
            const h = (d.value / niceMax) * 100;
            return (
              <button
                key={d.key}
                type="button"
                className="group relative flex h-full flex-1 cursor-pointer items-end justify-center outline-none"
                style={{ width: `${W}%` }}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                aria-label={`${d.label}: ${formatValue(d.value, unit)}${d.detail ? `, ${d.detail}` : ""}`}
              >
                {i === peak && active === null ? (
                  <span className="absolute text-[11px] font-semibold tabular-nums text-[#111827]" style={{ bottom: `calc(${h}% + 4px)` }}>
                    {formatValue(d.value, unit)}
                  </span>
                ) : null}
                <span
                  className="block w-full max-w-[24px] rounded-t-[4px] transition-[height,opacity] duration-500 ease-out group-focus-visible:ring-2 group-focus-visible:ring-[#1d4ed8] group-focus-visible:ring-offset-2 motion-reduce:transition-none"
                  style={{
                    height: d.value > 0 ? `max(${h}%, 3px)` : "0%",
                    background: VIZ.brand,
                    opacity: active === null || active === i ? 1 : 0.35,
                  }}
                />
              </button>
            );
          })}
        </div>
        {active !== null ? (
          <div
            className="pointer-events-none absolute z-10 rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5 text-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
            // Anchor slides from the tooltip's left edge (first bar) to its right edge (last bar) so it never leaves the card.
            style={{
              left: `calc(${(active + 0.5) * W}% - ${((active + 0.5) / data.length) * 32}px)`,
              // Sit just above the hovered bar, inside the plot, so the panel header stays readable.
              top: `max(0px, calc(${100 - (data[active].value / niceMax) * 100}% - 60px))`,
              transform: `translateX(-${((active + 0.5) / data.length) * 100}%)`,
            }}
          >
            <p className="whitespace-nowrap font-semibold text-[#111827]">{data[active].label}</p>
            <p className="whitespace-nowrap tabular-nums text-[#374151]">{formatValue(data[active].value, unit)}</p>
            {data[active].detail ? <p className="whitespace-nowrap text-[#6b7280]">{data[active].detail}</p> : null}
          </div>
        ) : null}
      </div>
      <div className="mt-1.5 flex pr-8">
        {data.map((d, i) => (
          <span
            key={d.key}
            className={`min-w-0 flex-1 text-center text-[10.5px] tabular-nums text-[#6b7280] ${
              showEveryLabel ? "truncate" : `overflow-visible whitespace-nowrap ${(data.length - 1 - i) % 4 ? "max-sm:invisible" : ""}`
            }`}
          >
            {showEveryLabel || (data.length - 1 - i) % 2 === 0 ? d.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function niceCeil(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value));
  const n = value / power;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * power;
}

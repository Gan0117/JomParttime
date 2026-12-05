import { toneFill, type VizTone } from "@/frontend/components/viz/tokens";

export interface HBarRow {
  label: string;
  value: number;
  display?: string;
  note?: string;
  tone?: VizTone;
}

/** Ranked horizontal bars: label · track · value, optional note underneath (MouManTAI p2-hbar). */
export function HBarList({ rows, max, ariaLabel }: { rows: HBarRow[]; max?: number; ariaLabel: string }) {
  const top = Math.max(max ?? 0, ...rows.map((row) => row.value), 1);
  return (
    <ul className="space-y-3" aria-label={ariaLabel}>
      {rows.map((row) => (
        <li key={row.label} className="grid grid-cols-[minmax(104px,1.2fr)_2fr_auto] items-center gap-x-3 gap-y-0.5 text-[13px]">
          <span className="truncate font-medium text-[#111827]" title={row.label}>{row.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-[#f3f4f6]" aria-hidden>
            <span
              className="block h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none"
              style={{ width: `${Math.max((row.value / top) * 100, row.value > 0 ? 3 : 0)}%`, background: toneFill(row.tone ?? "brand") }}
            />
          </span>
          <span className="min-w-[40px] text-right font-semibold tabular-nums text-[#111827]">{row.display ?? row.value}</span>
          {row.note ? <span className="col-span-3 text-[11.5px] text-[#9ca3af]">{row.note}</span> : null}
        </li>
      ))}
    </ul>
  );
}

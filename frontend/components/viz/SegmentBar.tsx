import { toneFill, type VizTone } from "@/frontend/components/viz/tokens";

export interface Segment {
  label: string;
  count: number;
  tone: VizTone;
}

/** Thin part-to-whole bar (8px, 2px surface gaps) with a counted legend so identity is never colour-alone. */
export function SegmentBar({ segments, ariaLabel }: { segments: Segment[]; ariaLabel: string }) {
  const total = segments.reduce((sum, segment) => sum + segment.count, 0);
  const visible = segments.filter((segment) => segment.count > 0);
  return (
    <div>
      <div className="flex h-2 gap-[2px] overflow-hidden rounded-full bg-[#f3f4f6]" role="img" aria-label={ariaLabel}>
        {visible.map((segment) => (
          <span
            key={segment.label}
            title={`${segment.label}: ${segment.count}`}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(segment.count / total) * 100}%`, background: toneFill(segment.tone) }}
          />
        ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#6b7280]">
        {segments.map((segment) => (
          <li key={segment.label} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: toneFill(segment.tone) }} aria-hidden />
            {segment.label}
            <span className="font-semibold tabular-nums text-[#111827]">{segment.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

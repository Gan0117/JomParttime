import { VIZ } from "@/frontend/components/viz/tokens";

/**
 * Progress ring with the headline figure in the centre (MouManTAI "NeedRing" pattern).
 * `parts` lets one ring show stacked shares (e.g. verified + checked-out of required).
 */
export function RingGauge({
  value,
  parts,
  center,
  caption,
  size = 120,
  stroke = 10,
  dark = false,
  label,
  className,
}: {
  /** 0–1. Ignored when `parts` is given. */
  value?: number;
  parts?: Array<{ value: number; color: string }>;
  center: string;
  caption?: string;
  size?: number;
  stroke?: number;
  dark?: boolean;
  /** Accessible description, e.g. "Passport 57% complete". */
  label: string;
  /** Extra classes, e.g. responsive h-/w- overrides of `size`. */
  className?: string;
}) {
  const r = 50 - stroke / 2;
  const circumference = 2 * Math.PI * r;
  const segments = parts ?? [{ value: value ?? 0, color: VIZ.brand }];
  const arcs = segments.reduce<Array<{ color: string; share: number; offset: number }>>((acc, segment) => {
    const offset = acc.reduce((sum, arc) => sum + arc.share, 0);
    acc.push({ color: segment.color, offset, share: Math.max(0, Math.min(segment.value, 1 - offset)) });
    return acc;
  }, []);

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} className={`shrink-0 ${className ?? ""}`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke={dark ? "rgba(255,255,255,0.12)" : VIZ.track} strokeWidth={stroke} />
      {arcs.map(({ color, share, offset }, i) => {
        if (share <= 0) return null;
        const gap = share < 1 ? 0.6 : 0;
        return (
          <circle
            key={i}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap={segments.length === 1 ? "round" : "butt"}
            strokeDasharray={`${Math.max(share * circumference - gap, 0)} ${circumference}`}
            strokeDashoffset={-offset * circumference}
            transform="rotate(-90 50 50)"
            className="transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none"
          />
        );
      })}
      <text
        x="50"
        y={caption ? 49 : 55}
        textAnchor="middle"
        className="font-heading"
        fontSize="20"
        fontWeight="700"
        fill={dark ? "#ffffff" : VIZ.ink}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {center}
      </text>
      {caption ? (
        <text x="50" y="64" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={dark ? "rgba(255,255,255,0.6)" : VIZ.textSecondary}>
          {caption}
        </text>
      ) : null}
    </svg>
  );
}

/**
 * Chart colour roles (DESIGN.md tokens). Brand blue is the single-series colour;
 * status hues are reserved for states and always ship with a text label.
 * Indigo stays reserved for AI surfaces and is not used in charts.
 */
export const VIZ = {
  brand: "#1d4ed8",
  brandSoft: "#dbeafe",
  ink: "#09090b",
  text: "#111827",
  textSecondary: "#6b7280",
  textMuted: "#9ca3af",
  grid: "#e5e7eb",
  track: "#f3f4f6",
  surface: "#ffffff",
  verified: "#16a34a",
  verifiedText: "#15803d",
  pending: "#d97706",
  pendingText: "#b45309",
  conflict: "#dc2626",
  conflictText: "#b91c1c",
  neutral: "#9ca3af",
} as const;

export type VizTone = "brand" | "verified" | "pending" | "conflict" | "neutral" | "ink" | "striped";

export function toneFill(tone: VizTone): string {
  switch (tone) {
    case "verified":
      return VIZ.verified;
    case "pending":
      return VIZ.pending;
    case "conflict":
      return VIZ.conflict;
    case "neutral":
      return VIZ.neutral;
    case "ink":
      return VIZ.ink;
    case "striped":
      return `repeating-linear-gradient(135deg, ${VIZ.brand} 0 4px, ${VIZ.brandSoft} 4px 8px)`;
    default:
      return VIZ.brand;
  }
}

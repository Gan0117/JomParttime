import { cn } from "@/frontend/lib/utils";

type Tone = "verified" | "pending" | "conflict" | "neutral" | "info";

const TONES: Record<Tone, { pill: string; dot: string }> = {
  verified: { pill: "bg-[#dcfce7] text-[#15803d]", dot: "bg-[#22c55e]" },
  pending: { pill: "bg-[#fef3c7] text-[#b45309]", dot: "bg-[#d97706]" },
  conflict: { pill: "bg-[#fee2e2] text-[#b91c1c]", dot: "bg-[#dc2626]" },
  info: { pill: "bg-[#eff6ff] text-[#1d4ed8]", dot: "bg-[#2563eb]" },
  neutral: { pill: "bg-[#f3f4f6] text-[#6b7280]", dot: "bg-[#9ca3af]" },
};

const STATUS_MAP: Record<string, { tone: Tone; label: string }> = {
  // ApplicationStatus
  PENDING: { tone: "pending", label: "Pending" },
  ACCEPTED: { tone: "verified", label: "Accepted" },
  REJECTED: { tone: "neutral", label: "Not selected" },
  WITHDRAWN: { tone: "neutral", label: "Withdrawn" },
  // JobStatus
  DRAFT: { tone: "pending", label: "Draft" },
  OPEN: { tone: "verified", label: "Open" },
  CLOSED: { tone: "neutral", label: "Closed" },
  CANCELLED: { tone: "neutral", label: "Cancelled" },
  // AttendanceStatus
  NOT_STARTED: { tone: "neutral", label: "Not started" },
  CHECKED_IN: { tone: "verified", label: "Checked in" },
  CHECKED_OUT: { tone: "pending", label: "Checked out" },
  VERIFIED: { tone: "verified", label: "Verified" },
  FLAGGED_FOR_REVIEW: { tone: "conflict", label: "Flagged for review" },
};

export function StatusPill({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const entry = STATUS_MAP[status] ?? { tone: "neutral" as Tone, label: status };
  const tone = TONES[entry.tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone.pill,
        className
      )}
    >
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />
      {label ?? entry.label}
    </span>
  );
}

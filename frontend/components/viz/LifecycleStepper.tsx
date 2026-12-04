import { APPLICATION_LIFECYCLE, applicationLifecycle } from "@/shared/lib/viz-math";
import { cn } from "@/frontend/lib/utils";

/** Segmented journey bar: Applied → Selected → Checked in → Checked out → Verified (MouManTAI LifecycleStepper). */
export function LifecycleStepper({ status, attendanceStatus }: { status: string; attendanceStatus: string | null }) {
  const { current, ended } = applicationLifecycle(status, attendanceStatus);
  const steps = APPLICATION_LIFECYCLE;
  const next = !ended ? steps[current + 1] : undefined;

  return (
    <div aria-label={`Step ${current + 1} of ${steps.length}: ${ended ?? steps[current]}`}>
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className={cn("font-semibold", ended ? "text-[#6b7280]" : "text-[#111827]")}>{ended ?? steps[current]}</span>
        <span className="tabular-nums text-[#9ca3af]">
          Step {current + 1} of {steps.length}
        </span>
      </div>
      <ol className="mt-1.5 grid grid-cols-5 gap-[3px]" aria-hidden>
        {steps.map((step, i) => (
          <li
            key={step}
            title={step}
            className={cn(
              "h-1.5 rounded-full",
              ended === "Flagged" && i === current
                ? "bg-[#dc2626]"
                : ended && i <= current
                  ? "bg-[#d1d5db]"
                  : i < current
                    ? "bg-[#1d4ed8]"
                    : i === current
                      ? "bg-[#1d4ed8] ring-2 ring-[#dbeafe]"
                      : "bg-[#f3f4f6]"
            )}
          />
        ))}
      </ol>
      <p className="mt-1 text-[11.5px] text-[#9ca3af]">
        {ended ? (ended === "Flagged" ? "PIC is reviewing this shift" : "Journey ended") : next ? `Next: ${next}` : "Journey complete"}
      </p>
    </div>
  );
}

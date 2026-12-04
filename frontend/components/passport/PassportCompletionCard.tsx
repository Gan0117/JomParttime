import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import type { PassportCompletion } from "@/shared/lib/passport-rules";

export function PassportCompletionCard({
  completion,
  compact = false,
}: {
  completion: PassportCompletion;
  compact?: boolean;
}) {
  const remaining = completion.items.filter((item) => !item.done);
  const items = compact ? remaining.slice(0, 3) : completion.items;

  return (
    <section className="rounded-[20px] border border-[#e5e7eb] p-5">
      <div className="flex items-baseline justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">Passport completion</p>
        <p className="font-heading text-xl font-bold tabular-nums text-[#09090b]">{completion.percent}%</p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#f3f4f6]" aria-hidden>
        <div className="h-full rounded-full bg-[#1d4ed8]" style={{ width: `${completion.percent}%` }} />
      </div>
      {items.length ? (
        <ul className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={item.key} className="flex items-center gap-2 text-sm">
              {item.done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803d]" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-[#d1d5db]" />
              )}
              <span className={item.done ? "text-[#6b7280] line-through" : "text-[#111827]"}>{item.label}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-[#15803d]">Your passport is complete.</p>
      )}
      <Link href="/profile" className="mt-4 inline-flex text-sm font-semibold text-[#1d4ed8] hover:underline">
        Edit profile
      </Link>
    </section>
  );
}

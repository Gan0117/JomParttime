import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export function StatTile({ label, value, icon: Icon, tone = "neutral" }: {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: "neutral" | "pending" | "conflict" | "verified";
}) {
  const toneClass = {
    neutral: "text-[#6b7280]",
    pending: "text-[#b45309]",
    conflict: "text-[#b91c1c]",
    verified: "text-[#15803d]",
  }[tone];
  return (
    <div className="rounded-2xl border border-[#e5e7eb] p-4">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
        <Icon className={`h-3.5 w-3.5 ${toneClass}`} />
        {label}
      </p>
      <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[#09090b]">{value}</p>
    </div>
  );
}

export function Panel({ title, href, linkLabel = "View all", children }: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[20px] border border-[#e5e7eb] p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold text-[#111827]">{title}</h2>
        {href ? (
          <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-[#1d4ed8] hover:underline">
            {linkLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function EmptyLine({ children }: { children: React.ReactNode }) {
  return <p className="py-2 text-sm text-[#9ca3af]">{children}</p>;
}

export function DashboardHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">{eyebrow}</p>
      <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
        {title}
      </h1>
      <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">{subtitle}</p>
    </div>
  );
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export function StatTile({ label, value, icon: Icon, tone = "neutral", href }: {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: "neutral" | "pending" | "conflict" | "verified";
  /** Makes the whole tile a link to where that number comes from. */
  href?: string;
}) {
  const toneClass = {
    neutral: "text-[#6b7280]",
    pending: "text-[#b45309]",
    conflict: "text-[#b91c1c]",
    verified: "text-[#15803d]",
  }[tone];
  const body = (
    <>
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
        <Icon className={`h-3.5 w-3.5 shrink-0 ${toneClass}`} />
        <span className="min-w-0 flex-1">{label}</span>
        {href ? <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#6b7280] transition-colors group-hover:text-[#1d4ed8]" aria-hidden /> : null}
      </p>
      <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[#09090b]">{value}</p>
    </>
  );
  if (!href) return <div className="rounded-2xl border border-[#e5e7eb] p-4">{body}</div>;
  return (
    <Link
      href={href}
      className="group block rounded-2xl border border-[#e5e7eb] p-4 transition-colors hover:border-[#1d4ed8] hover:bg-[#f8faff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
    >
      {body}
    </Link>
  );
}

export function Panel({ title, href, linkLabel = "View all", id, children }: {
  title: string;
  id?: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 rounded-[20px] border border-[#e5e7eb] p-5">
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
  return <p className="py-2 text-sm text-[#6b7280]">{children}</p>;
}

export function DashboardHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">{eyebrow}</p>
      <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
        {title}
      </h1>
      <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">{subtitle}</p>
    </div>
  );
}

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getNavItems, type ShellRole } from "@/frontend/components/layout/nav-config";

const DESCRIPTIONS: Record<string, string> = {
  "/marketplace": "Browse open part-time shifts and apply.",
  "/calendar": "Your conflict-free schedule across every source.",
  "/bot": "Paste a WhatsApp or Telegram job message for ILMU AI.",
  "/attendance": "Live-camera check-in and check-out for accepted shifts.",
  "/passport": "Your verified Work Passport and share link.",
  "/profile": "Your profile and ComCard.",
  "/employer/jobs": "Your shift listings, applicants and attendance.",
  "/reviews": "Post-shift reviews for your workers.",
  "/employer/profile": "Company and PIC details.",
};

interface DashboardWelcomeProps {
  role: ShellRole;
  fullName: string;
  companyName: string | null;
}

export function DashboardWelcome({ role, fullName, companyName }: DashboardWelcomeProps) {
  const firstName = fullName.trim().split(/\s+/)[0] || fullName;
  const shortcuts = getNavItems(role).filter((item) => item.href !== "/dashboard");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
        {role === "EMPLOYER" ? `EMPLOYER · ${companyName ?? "COMPANY"}` : "WORKER DASHBOARD"}
      </p>
      <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
        Welcome back, {firstName}
      </h1>
      <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
        Your Work. Your Word. Your Reputation.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-start gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-4 transition hover:border-[#d1d5db] hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] sm:p-6"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eff6ff] text-[#1d4ed8]">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 font-heading text-base font-semibold text-[#111827]">
                  {item.label}
                  <ArrowRight className="h-4 w-4 text-[#9ca3af] transition group-hover:translate-x-0.5 group-hover:text-[#111827]" />
                </span>
                <span className="mt-1 block text-sm text-[#6b7280]">
                  {DESCRIPTIONS[item.href] ?? ""}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}

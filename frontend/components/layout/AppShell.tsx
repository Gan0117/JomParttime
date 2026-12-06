import { Suspense } from "react";
import { MobileTabBar } from "@/frontend/components/layout/MobileTabBar";
import { NavigationProgress } from "@/frontend/components/layout/NavigationProgress";
import { TopNav } from "@/frontend/components/layout/TopNav";
import type { ShellRole } from "@/frontend/components/layout/nav-config";

export interface AppShellUser {
  role: ShellRole;
  fullName: string;
  companyName?: string | null;
}

/**
 * Role-aware authenticated shell (desktop top nav + mobile bottom tab bar).
 * Used by `app/(dashboard)/layout.tsx`; reusable by routes outside the
 * `(dashboard)` group (e.g. `/bot`) via their own layout.
 */
export function AppShell({ user, children }: { user: AppShellUser; children: React.ReactNode }) {
  const subtitle =
    user.role === "EMPLOYER"
      ? `Employer · ${user.companyName ?? "Company"}`
      : "Worker";

  return (
    <div className="min-h-screen bg-white">
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      <Suspense
        fallback={
          <header
            aria-hidden
            className="sticky top-0 z-40 h-[65px] border-b border-[#e5e7eb] bg-white/95 backdrop-blur"
          />
        }
      >
        <TopNav role={user.role} displayName={user.fullName} subtitle={subtitle} />
      </Suspense>
      {/* Bottom padding keeps content clear of the 64px mobile tab bar. */}
      <div className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</div>
      <Suspense
        fallback={
          <nav
            aria-hidden
            className="fixed inset-x-0 bottom-0 z-40 h-[calc(4rem+env(safe-area-inset-bottom)+1px)] border-t border-[#e5e7eb] bg-white/95 backdrop-blur md:hidden"
          />
        }
      >
        <MobileTabBar role={user.role} />
      </Suspense>
    </div>
  );
}

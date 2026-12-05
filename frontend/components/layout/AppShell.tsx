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
      <TopNav role={user.role} displayName={user.fullName} subtitle={subtitle} />
      {/* Bottom padding keeps content clear of the 64px mobile tab bar. */}
      <div className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</div>
      <MobileTabBar role={user.role} />
    </div>
  );
}

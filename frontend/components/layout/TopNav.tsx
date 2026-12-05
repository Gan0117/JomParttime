"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/frontend/lib/utils";
import { BrandMark } from "@/frontend/components/layout/BrandMark";
import { NotificationBell } from "@/frontend/components/layout/NotificationBell";
import { UserMenu } from "@/frontend/components/layout/UserMenu";
import {
  getNavItems,
  isNavItemActive,
  type ShellRole,
} from "@/frontend/components/layout/nav-config";

interface TopNavProps {
  role: ShellRole;
  displayName: string;
  subtitle: string;
}

/**
 * DESIGN.md `nav-bar`: 64px white bar with a 1px hairline.
 * Links appear from `md`; icon-only at `md`, icon + label from `lg`.
 * Below `md` the MobileTabBar takes over and only brand + user menu remain.
 */
export function TopNav({ role, displayName, subtitle }: TopNavProps) {
  const pathname = usePathname();
  const view = useSearchParams().get("view");
  const routeKey = `${pathname}?${view ?? ""}`;
  const [pending, setPending] = useState<{ href: string; fromKey: string } | null>(null);
  const pendingHref = pending && pending.fromKey === routeKey ? pending.href : null;
  const items = getNavItems(role);

  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e7eb] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <BrandMark href="/dashboard" />

        <nav aria-label="Main" className="hidden flex-1 items-center justify-center gap-0.5 md:flex">
          {items.map((item) => {
            const isCurrent = isNavItemActive(pathname, item.href, view);
            const active = pendingHref ? pendingHref === item.href : isCurrent;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                title={item.label}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  if (
                    event.button !== 0 ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey ||
                    isCurrent
                  ) {
                    return;
                  }
                  setPending({ href: item.href, fromKey: routeKey });
                }}
                className={cn(
                  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#eff6ff] text-[#1d4ed8]"
                    : "text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]"
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="sr-only lg:not-sr-only">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <NotificationBell role={role} />
          <UserMenu role={role} displayName={displayName} subtitle={subtitle} />
        </div>
      </div>
    </header>
  );
}

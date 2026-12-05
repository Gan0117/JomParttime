"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/frontend/lib/utils";
import {
  getTabItems,
  isNavItemActive,
  type ShellRole,
} from "@/frontend/components/layout/nav-config";

/**
 * DESIGN.md `mobile-tab-bar`: fixed 64px bottom bar below `md`,
 * 5 core icons with 11px labels, royal-blue active indicator.
 */
export function MobileTabBar({ role }: { role: ShellRole }) {
  const pathname = usePathname();
  const view = useSearchParams().get("view");
  const routeKey = `${pathname}?${view ?? ""}`;
  const [pending, setPending] = useState<{ href: string; fromKey: string } | null>(null);
  const pendingHref = pending && pending.fromKey === routeKey ? pending.href : null;
  const tabs = getTabItems(role);

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e5e7eb] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid h-16" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => {
          const isCurrent = isNavItemActive(pathname, tab.href, view);
          const active = pendingHref ? pendingHref === tab.href : isCurrent;
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                prefetch={true}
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
                  setPending({ href: tab.href, fromKey: routeKey });
                }}
                className={cn(
                  "relative flex h-full min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium",
                  active ? "text-[#1d4ed8]" : "text-[#6b7280]"
                )}
              >
                {active ? (
                  <span aria-hidden className="absolute top-0 h-0.5 w-8 rounded-full bg-[#1d4ed8]" />
                ) : null}
                <Icon className="h-5 w-5" />
                {tab.shortLabel ?? tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

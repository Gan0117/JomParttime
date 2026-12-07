"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ClipboardList, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { toast } from "sonner";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import { getProfileHref, type ShellRole } from "@/frontend/components/layout/nav-config";

interface UserMenuProps {
  role: ShellRole;
  displayName: string;
  subtitle: string;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "");
  return letters.join("") || "J";
}

export function UserMenu({ role, displayName, subtitle }: UserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await apiClient<{ loggedOut: boolean }>("/api/auth/logout", { method: "POST" });
      setOpen(false);
      router.push("/login");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof ApiClientError ? error.message : "Unable to sign out right now."
      );
      setSigningOut(false);
    }
  }

  const itemClass =
    "flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#e5e7eb] bg-white py-1 pl-1 pr-2.5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eef2ff] text-xs font-semibold text-[#1d4ed8]">
          {initialsOf(displayName)}
        </span>
        <span className="hidden max-w-[140px] truncate xl:inline">{displayName}</span>
        <ChevronDown className="h-4 w-4 text-[#6b7280]" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-[#e5e7eb] bg-white p-2 shadow-[0_10px_30px_rgba(0,0,0,0.08)]"
        >
          <div className="border-b border-[#f0f1f4] px-3 pb-3 pt-2">
            <p className="truncate text-sm font-semibold text-[#09090b]">{displayName}</p>
            <p className="truncate text-xs text-[#6b7280]">{subtitle}</p>
          </div>
          <div className="pt-2">
            <Link href="/dashboard" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
              <LayoutDashboard className="h-4 w-4 text-[#6b7280]" />
              Dashboard
            </Link>
            <Link
              href={getProfileHref(role)}
              role="menuitem"
              className={itemClass}
              onClick={() => setOpen(false)}
            >
              <UserRound className="h-4 w-4 text-[#6b7280]" />
              {role === "EMPLOYER" ? "Company Profile" : "My Profile"}
            </Link>
            {role === "WORKER" ? (
              <Link
                href="/applications"
                role="menuitem"
                className={itemClass}
                onClick={() => setOpen(false)}
              >
                <ClipboardList className="h-4 w-4 text-[#6b7280]" />
                My Applications
              </Link>
            ) : null}
            <button
              type="button"
              role="menuitem"
              disabled={signingOut}
              onClick={handleSignOut}
              className={`${itemClass} disabled:text-[#9ca3af]`}
            >
              <LogOut className="h-4 w-4 text-[#6b7280]" />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

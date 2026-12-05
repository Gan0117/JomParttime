"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, CheckCircle2, CircleSlash, Clock, Star, type LucideIcon } from "lucide-react";
import { apiClient } from "@/frontend/lib/api-client";
import { cn } from "@/frontend/lib/utils";
import type { ShellRole } from "@/frontend/components/layout/nav-config";
import type { NotificationFeedDto, NotificationItem, NotificationTone } from "@/shared/validations/notification";

const POLL_MS = 60_000;
const CACHE_TTL_MS = 30_000;
const INITIAL_DEFER_MS = 600;
const MAX_SEEN = 300;

let feedCache: { role: ShellRole; fetchedAt: number; feed: NotificationFeedDto } | null = null;

function getFreshCache(role: ShellRole): NotificationFeedDto | null {
  if (!feedCache || feedCache.role !== role) return null;
  if (Date.now() - feedCache.fetchedAt >= CACHE_TTL_MS) return null;
  return feedCache.feed;
}

const TONE: Record<NotificationTone, { icon: LucideIcon; className: string }> = {
  verified: { icon: CheckCircle2, className: "bg-[#ecfdf5] text-[#047857]" },
  pending: { icon: Clock, className: "bg-[#fffbeb] text-[#b45309]" },
  conflict: { icon: AlertTriangle, className: "bg-[#fef2f2] text-[#b91c1c]" },
  neutral: { icon: CircleSlash, className: "bg-[#f3f4f6] text-[#4b5563]" },
  info: { icon: Star, className: "bg-[#eff6ff] text-[#1d4ed8]" },
};

function seenKey(role: ShellRole) {
  return `jp-notifications-seen:${role}`;
}

function readSeen(role: ShellRole): Set<string> {
  try {
    const raw = window.localStorage.getItem(seenKey(role));
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function writeSeen(role: ShellRole, seen: Set<string>) {
  try {
    window.localStorage.setItem(seenKey(role), JSON.stringify([...seen].slice(-MAX_SEEN)));
  } catch {
    // Storage full or blocked: unread dots simply reappear next visit.
  }
}

function timeAgo(iso: string, now: number): string {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

/**
 * In-app notification bell (FR-10.1–10.4). Polls the derived feed, keeps
 * read state in this browser, and links every item to the page that acts on it.
 */
export function NotificationBell({ role }: { role: ShellRole }) {
  const cached = getFreshCache(role);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[] | null>(() => cached?.items ?? null);
  const [failed, setFailed] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(() => (cached ? readSeen(role) : new Set()));
  const [now, setNow] = useState(() => (cached ? Date.parse(cached.generatedAt) : 0));
  const containerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (force = false) => {
      if (!force) {
        const fresh = getFreshCache(role);
        if (fresh) {
          setSeen(readSeen(role));
          setItems(fresh.items);
          setNow(Date.parse(fresh.generatedAt));
          setFailed(false);
          return;
        }
      }
      try {
        const feed = await apiClient<NotificationFeedDto>("/api/notifications");
        feedCache = { role, fetchedAt: Date.now(), feed };
        // Re-read on every poll so other tabs' "mark read" carries over.
        setSeen(readSeen(role));
        setItems(feed.items);
        setNow(Date.parse(feed.generatedAt));
        setFailed(false);
      } catch {
        setFailed(true);
      }
    },
    [role]
  );

  useEffect(() => {
    const hasFresh = Boolean(getFreshCache(role));
    const first = hasFresh ? null : window.setTimeout(() => void load(false), INITIAL_DEFER_MS);
    const timer = window.setInterval(() => void load(true), POLL_MS);
    function onVisible() {
      if (document.visibilityState === "visible") void load(false);
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      if (first !== null) window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, role]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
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

  const unread = (items ?? []).filter((item) => !seen.has(item.id));

  function markSeen(ids: string[]) {
    const next = new Set(seen);
    ids.forEach((id) => next.add(id));
    setSeen(next);
    writeSeen(role, next);
  }

  function toggle() {
    if (!open) void load(true);
    setOpen((value) => !value);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread.length ? `Notifications, ${unread.length} unread` : "Notifications"}
        title="Notifications"
        className="relative grid h-11 w-11 place-items-center rounded-full border border-[#e5e7eb] bg-white text-[#374151] hover:bg-[#f3f4f6]"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread.length ? (
          <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#dc2626] px-1 text-[10.5px] font-bold tabular-nums leading-none text-white ring-2 ring-white">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 top-full z-50 mt-2 w-[23rem] overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.08)] max-sm:fixed max-sm:inset-x-3 max-sm:top-[68px] max-sm:mt-0 max-sm:w-auto"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#f0f1f4] px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[#09090b]">Notifications</p>
              <p className="text-xs text-[#6b7280]">
                {unread.length ? `${unread.length} unread` : "You're all caught up"} · last 30 days
              </p>
            </div>
            {unread.length ? (
              <button
                type="button"
                onClick={() => markSeen(unread.map((item) => item.id))}
                className="min-h-[36px] shrink-0 rounded-full px-3 text-xs font-semibold text-[#1d4ed8] hover:bg-[#eff6ff]"
              >
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-[min(28rem,70vh)] overflow-y-auto overscroll-contain p-1.5">
            {items === null ? (
              <p className="px-3 py-6 text-center text-sm text-[#6b7280]">{failed ? "Couldn't load notifications." : "Loading…"}</p>
            ) : items.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-[#6b7280]">
                {role === "EMPLOYER"
                  ? "New applicants, check-outs to verify and worker reviews will show up here."
                  : "Application decisions, shift reminders, clashes and reviews will show up here."}
              </p>
            ) : (
              <ul>
                {items.map((item) => {
                  const tone = TONE[item.tone];
                  const Icon = tone.icon;
                  const isUnread = !seen.has(item.id);
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          markSeen([item.id]);
                          setOpen(false);
                        }}
                        className={cn(
                          "flex gap-3 rounded-xl px-2.5 py-2.5 hover:bg-[#f3f4f6]",
                          isUnread && "bg-[#f8faff]"
                        )}
                      >
                        <span className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full", tone.className)} aria-hidden>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("block break-words text-[13.5px] leading-snug text-[#111827]", isUnread && "font-semibold")}>
                            {item.title}
                          </span>
                          <span className="mt-0.5 block break-words text-[12.5px] leading-snug text-[#6b7280]">{item.body}</span>
                          <span className="mt-1 block text-[11.5px] text-[#6b7280]">
                            {timeAgo(item.at, now)}
                            {isUnread ? <span className="font-semibold text-[#1d4ed8]"> · New</span> : null}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

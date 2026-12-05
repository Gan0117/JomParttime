"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  Camera,
  Clock,
  Download,
  MapPin,
  Sparkles,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/frontend/components/ui/tabs";
import { ConflictAlertDialog } from "@/frontend/components/calendar/ConflictAlertDialog";
import {
  EventSourceBadge,
  EventStatusBadge,
} from "@/frontend/components/calendar/EventBadge";
import { cn } from "@/frontend/lib/utils";
import type {
  CalendarEventDto,
  CalendarSummaryDto,
} from "@/shared/validations/calendar";

interface ShiftCalendarProps {
  initialEvents: CalendarEventDto[];
  initialSummary: CalendarSummaryDto;
}

type FilterTab = "ALL" | "CONFIRMED" | "PENDING" | "CONFLICTS";
type ViewMode = "AGENDA" | "WEEK";

function formatMytDateHeading(iso: string): string {
  return new Date(iso).toLocaleDateString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatMytDateKey(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function formatMytTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function ShiftCalendar({
  initialEvents,
  initialSummary,
}: ShiftCalendarProps) {
  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [viewMode, setViewMode] = useState<ViewMode>("AGENDA");
  const [selectedConflictEvent, setSelectedConflictEvent] =
    useState<CalendarEventDto | null>(null);

  const filteredEvents = useMemo(() => {
    if (filter === "CONFIRMED") {
      return initialEvents.filter((e) => e.status === "CONFIRMED");
    }
    if (filter === "PENDING") {
      return initialEvents.filter((e) => e.status === "PENDING_CONFIRMATION");
    }
    if (filter === "CONFLICTS") {
      return initialEvents.filter((e) => e.status === "CONFLICTED");
    }
    return initialEvents;
  }, [initialEvents, filter]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<
      string,
      { label: string; items: CalendarEventDto[] }
    >();

    for (const event of filteredEvents) {
      const key = formatMytDateKey(event.startAt);
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(event);
      } else {
        groups.set(key, {
          label: formatMytDateHeading(event.startAt),
          items: [event],
        });
      }
    }

    return Array.from(groups.entries());
  }, [filteredEvents]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Action Bar */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
            UNIFIED SHIFT SCHEDULE · MYT (UTC+8)
          </p>
          <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
            Conflict-Free Shift Calendar
          </h1>
          <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
            Combines accepted marketplace jobs and external chat commitments in
            one timeline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/api/calendar/export"
            download="jomparttime-schedule.ics"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#e5e7eb] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
          >
            <Download className="h-4 w-4 text-[#1d4ed8]" />
            Export .ics
          </a>

          <Link
            href="/bot"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#6d6ce8] px-5 text-sm font-semibold text-white hover:bg-[#5b5ad6]"
          >
            <Sparkles className="h-4 w-4" />
            + Capture Chat Shift
          </Link>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
        <div className="min-w-0 rounded-2xl border border-[#e5e7eb] bg-white p-3 sm:p-4">
          <p className="text-[10px] font-semibold uppercase leading-tight tracking-[0.08em] text-[#6b7280] sm:text-[11px]">
            CONFIRMED
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#15803d] tabular-nums">
            {initialSummary.confirmed}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[#e5e7eb] bg-white p-3 sm:p-4">
          <p className="text-[10px] font-semibold uppercase leading-tight tracking-[0.08em] text-[#6b7280] sm:text-[11px]">
            PENDING REVIEW
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#b45309] tabular-nums">
            {initialSummary.pending}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[#e5e7eb] bg-white p-3 sm:p-4">
          <p className="text-[10px] font-semibold uppercase leading-tight tracking-[0.08em] text-[#6b7280] sm:text-[11px]">
            CONFLICTS
          </p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#b91c1c] tabular-nums">
            {initialSummary.conflicted}
          </p>
        </div>
      </div>

      {/* Filter Tabs + View Toggle */}
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Tabs
          value={filter}
          onValueChange={(v) => setFilter(v as FilterTab)}
          className="w-full sm:w-auto"
        >
          <TabsList className="grid !h-auto w-full grid-cols-2 gap-1.5 rounded-2xl bg-[#f3f4f6] p-1.5 sm:inline-flex sm:w-auto sm:rounded-full">
            <TabsTrigger value="ALL" className="min-h-[38px] rounded-full text-xs sm:px-4">
              All ({initialSummary.total})
            </TabsTrigger>
            <TabsTrigger
              value="CONFIRMED"
              className="min-h-[38px] rounded-full text-xs sm:px-4"
            >
              Confirmed
            </TabsTrigger>
            <TabsTrigger
              value="PENDING"
              className="min-h-[38px] rounded-full text-xs sm:px-4"
            >
              Pending
            </TabsTrigger>
            <TabsTrigger
              value="CONFLICTS"
              className="min-h-[38px] rounded-full text-xs sm:px-4"
            >
              Conflicts
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="inline-flex self-start rounded-full border border-[#e5e7eb] bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode("AGENDA")}
            className={cn(
              "min-h-[34px] rounded-full px-3.5 text-xs font-medium transition-colors",
              viewMode === "AGENDA"
                ? "bg-[#09090b] text-white"
                : "text-[#6b7280] hover:text-[#111827]"
            )}
          >
            Agenda
          </button>
          <button
            type="button"
            onClick={() => setViewMode("WEEK")}
            className={cn(
              "min-h-[34px] rounded-full px-3.5 text-xs font-medium transition-colors",
              viewMode === "WEEK"
                ? "bg-[#09090b] text-white"
                : "text-[#6b7280] hover:text-[#111827]"
            )}
          >
            By Day
          </button>
        </div>
      </div>

      {/* Empty State or Shift List */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-[20px] border border-[#e5e7eb] bg-white p-10 text-center">
          <Calendar className="mx-auto h-8 w-8 text-[#9ca3af]" />
          <h2 className="mt-3 font-heading text-lg font-semibold text-[#09090b]">
            No shifts match this filter
          </h2>
          <p className="mt-1 text-sm text-[#6b7280]">
            Apply to shifts in the Marketplace or capture a WhatsApp/Telegram
            offer using JomParttime Bot.
          </p>
        </div>
      ) : (
        <div
          className={cn(
            viewMode === "WEEK"
              ? "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
              : "space-y-6"
          )}
        >
          {groupedByDate.map(([dateKey, group]) => (
            <section
              key={dateKey}
              className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6"
            >
              <h2 className="border-b border-[#f0f1f4] pb-3 font-heading text-base font-semibold text-[#09090b]">
                {group.label}
              </h2>

              <div className="mt-4 space-y-3">
                {group.items.map((event) => (
                  <article
                    key={event.id}
                    className={cn(
                      "rounded-2xl border p-4 transition-colors",
                      event.status === "CONFLICTED"
                        ? "border-[#fecaca] bg-[#fee2e2]/30"
                        : event.status === "PENDING_CONFIRMATION"
                          ? "border-[#fde68a] bg-[#fef3c7]/30"
                          : "border-[#e5e7eb] bg-white"
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words font-heading text-base font-semibold text-[#09090b]">
                          {event.title}
                        </h3>
                        {event.companyName && (
                          <p className="text-xs text-[#6b7280]">
                            {event.companyName}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <EventStatusBadge status={event.status} />
                        <EventSourceBadge source={event.source} />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#374151]">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#111827] tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#1d4ed8]" />
                        {formatMytTime(event.startAt)} –{" "}
                        {formatMytTime(event.endAt)} MYT
                      </span>

                      {event.venue && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#374151]">
                          <MapPin className="h-3.5 w-3.5 text-[#6b7280]" />
                          {event.venue}
                        </span>
                      )}

                      {event.hourlyRate !== null && (
                        <span className="rounded-md bg-[#f3f4f6] px-2 py-0.5 font-mono text-xs font-medium text-[#1d4ed8] tabular-nums">
                          RM{event.hourlyRate}/hr
                        </span>
                      )}
                    </div>

                    {event.dressCode && (
                      <p className="mt-2 text-xs text-[#6b7280]">
                        <strong>Dress code:</strong> {event.dressCode}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {event.applicationId && (
                        <Link
                          href={`/attendance/${event.applicationId}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#09090b] px-4 text-xs font-semibold text-white hover:bg-[#18181b]"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          Check In / Attendance
                        </Link>
                      )}

                      {event.conflictsWith.length > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedConflictEvent(event)}
                          className="h-[38px] rounded-full border-[#fecaca] bg-white px-4 text-xs font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
                        >
                          <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
                          View Overlap ({event.conflictsWith.length})
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <ConflictAlertDialog
        event={selectedConflictEvent}
        open={Boolean(selectedConflictEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedConflictEvent(null);
        }}
      />
    </div>
  );
}

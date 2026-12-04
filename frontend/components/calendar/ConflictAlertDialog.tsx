"use client";

import { AlertTriangle, Clock, MapPin } from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/frontend/components/ui/dialog";
import { EventSourceBadge } from "@/frontend/components/calendar/EventBadge";
import type { CalendarEventDto } from "@/shared/validations/calendar";

interface ConflictAlertDialogProps {
  event: CalendarEventDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatMytRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const datePart = start.toLocaleDateString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const startTime = start.toLocaleTimeString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const endTime = end.toLocaleTimeString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${datePart} · ${startTime}–${endTime} MYT`;
}

export function ConflictAlertDialog({
  event,
  open,
  onOpenChange,
}: ConflictAlertDialogProps) {
  if (!event) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[20px] border border-[#e5e7eb] bg-white sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[#b91c1c]">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <DialogTitle className="font-heading text-lg font-bold text-[#09090b]">
              Schedule Overlap Details
            </DialogTitle>
          </div>
          <DialogDescription className="text-sm text-[#6b7280]">
            &ldquo;{event.title}&rdquo; overlaps with the following shift(s).
            Nothing is cancelled automatically — review and coordinate with your
            PIC if needed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {event.conflictsWith.map((conflict) => (
            <div
              key={conflict.id}
              className="rounded-xl border border-[#fecaca] bg-[#fee2e2]/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-heading text-sm font-semibold text-[#09090b]">
                  {conflict.title}
                </span>
                <EventSourceBadge source={conflict.source} />
              </div>
              <div className="mt-2 space-y-1 text-xs text-[#374151]">
                <p className="flex items-center gap-1.5 font-mono tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-[#b91c1c]" />
                  {formatMytRange(conflict.startAt, conflict.endAt)}
                </p>
                {conflict.venue && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#6b7280]" />
                    {conflict.venue}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-11 w-full rounded-full bg-[#09090b] text-sm font-semibold text-white hover:bg-[#18181b] sm:w-auto"
          >
            Got It
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

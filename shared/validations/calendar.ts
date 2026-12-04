import { z } from "zod";

export const checkConflictSchema = z
  .object({
    startAt: z
      .string()
      .datetime({ offset: true, message: "startAt must be a valid ISO datetime." }),
    endAt: z
      .string()
      .datetime({ offset: true, message: "endAt must be a valid ISO datetime." }),
    excludeId: z.string().trim().min(1).optional(),
    bufferMinutes: z.number().int().min(0).max(720).default(60),
  })
  .superRefine((data, ctx) => {
    if (new Date(data.endAt) <= new Date(data.startAt)) {
      ctx.addIssue({
        code: "custom",
        path: ["endAt"],
        message: "endAt must be after startAt.",
      });
    }
  });

export const calendarQuerySchema = z.object({
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  includePending: z.boolean().default(true),
});

export type CalendarEventSource = "MARKETPLACE" | "EXTERNAL_CHAT";
export type CalendarEventStatus =
  | "CONFIRMED"
  | "PENDING_CONFIRMATION"
  | "CONFLICTED";

export interface CalendarConflictItem {
  id: string;
  title: string;
  source: CalendarEventSource;
  startAt: string;
  endAt: string;
  venue: string | null;
}

export interface CalendarEventDto {
  id: string;
  source: CalendarEventSource;
  title: string;
  companyName: string | null;
  venue: string | null;
  startAt: string;
  endAt: string;
  hourlyRate: number | null;
  dressCode: string | null;
  instructions: string | null;
  status: CalendarEventStatus;
  applicationId: string | null;
  captureId: string | null;
  conflictsWith: CalendarConflictItem[];
}

export interface ConflictCheckResultDto {
  hasConflict: boolean;
  conflicts: CalendarConflictItem[];
  bufferWarnings: CalendarConflictItem[];
}

export interface CalendarSummaryDto {
  total: number;
  confirmed: number;
  pending: number;
  conflicted: number;
}

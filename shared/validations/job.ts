import { z } from "zod";
import {
  buildMytDateTime,
  dateStringSchema,
  timeStringSchema,
} from "@/shared/validations/capture";
import type { CalendarConflictItem } from "@/shared/validations/calendar";
import type { ApplicationStatusValue, JobStatusValue } from "@/shared/lib/job-rules";

/**
 * Marketplace / Employer validation schemas & DTOs (P2-T2).
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value.length ? value : null))
    .nullable()
    .optional();

const moneySchema = z.number().nonnegative().max(100000).nullable().optional();

const jobFieldShape = {
  title: z.string().trim().min(2, "Job title must be at least 2 characters.").max(160),
  description: z.string().trim().min(1, "Description is required.").max(4000),
  category: optionalText(80),
  venue: z.string().trim().min(2, "Venue must be at least 2 characters.").max(240),
  address: optionalText(300),
  jobDate: dateStringSchema,
  startTime: timeStringSchema,
  endTime: timeStringSchema,
  hourlyRate: moneySchema,
  totalPayment: moneySchema,
  requiredWorkers: z
    .number()
    .int("Required workers must be a whole number.")
    .min(1, "At least 1 worker is required.")
    .max(500),
  dressCode: optionalText(240),
  instructions: optionalText(1000),
};

function refineTimes(
  data: { jobDate?: string; startTime?: string; endTime?: string },
  ctx: z.RefinementCtx
) {
  if (data.jobDate && data.startTime && data.endTime) {
    if (buildMytDateTime(data.jobDate, data.endTime) <= buildMytDateTime(data.jobDate, data.startTime)) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "End time must be after start time." });
    }
  }
}

export const createJobSchema = z
  .object({
    ...jobFieldShape,
    endDate: dateStringSchema.nullable().optional(),
    jobDates: z
      .array(dateStringSchema)
      .max(14, "You can create up to 14 shift days at once.")
      .optional(),
    publish: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    refineTimes(data, ctx);
    if (data.endDate && data.jobDate && data.endDate < data.jobDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be on or after start date.",
      });
    }
  });

/** PUT /api/jobs/:id — partial field edits and/or a status change. */
export const updateJobSchema = z
  .object(jobFieldShape)
  .partial()
  .extend({ status: z.enum(["DRAFT", "OPEN", "CLOSED", "CANCELLED"]).optional() })
  .superRefine(refineTimes);

export const jobListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  date: dateStringSchema.optional(),
  dateFrom: dateStringSchema.optional(),
  dateTo: dateStringSchema.optional(),
  minRate: z.coerce.number().nonnegative().max(10000).optional(),
  maxRate: z.coerce.number().nonnegative().max(10000).optional(),
  sort: z.enum(["soonest", "highest_pay"]).optional(),
});

export const applyToJobSchema = z
  .object({
    /** Worker acknowledged a calendar conflict warning before applying. */
    acknowledgeConflict: z.boolean().default(false),
  })
  .default({ acknowledgeConflict: false });

export const updateApplicationStatusSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED", "WITHDRAWN"]),
  /** Employer acknowledged that accepting overlaps the worker's calendar. */
  acknowledgeConflict: z.boolean().default(false),
});

export const requestCancellationSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please provide at least 5 characters explaining the reason.")
    .max(300, "Reason must be at most 300 characters."),
});

export const decideCancellationSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
});

export type RequestCancellationInput = z.infer<typeof requestCancellationSchema>;
export type DecideCancellationInput = z.infer<typeof decideCancellationSchema>;

export interface ApplicationCancelRequestDto {
  requestedBy: "WORKER" | "EMPLOYER";
  reason: string;
  requestedAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export const updateEmployerProfileSchema = z.object({
  companyName: z.string().trim().min(2, "Company name must be at least 2 characters.").max(160),
  description: optionalText(2000),
  industry: optionalText(120),
  phone: optionalText(40),
  website: z
    .union([z.literal(""), z.string().trim().url("Website must be a valid URL.").max(300)])
    .transform((value) => (value ? value : null))
    .nullable()
    .optional(),
  fullName: z.string().trim().min(2, "PIC name must be at least 2 characters.").max(120).optional(),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
export type JobListQuery = z.infer<typeof jobListQuerySchema>;
export type UpdateApplicationStatusInput = z.infer<typeof updateApplicationStatusSchema>;
export type UpdateEmployerProfileInput = z.infer<typeof updateEmployerProfileSchema>;

// ---------- DTOs ----------

export interface JobSummaryDto {
  id: string;
  title: string;
  category: string | null;
  venue: string;
  address: string | null;
  startAt: string;
  endAt: string;
  hourlyRate: number | null;
  totalPayment: number | null;
  currency: string;
  requiredWorkers: number;
  acceptedCount: number;
  status: JobStatusValue;
  companyName: string;
  dressCode: string | null;
}

export interface JobDetailDto extends JobSummaryDto {
  description: string;
  instructions: string | null;
  employer: { companyName: string; industry: string | null; website: string | null };
  /** Present only for a signed-in worker. */
  myApplication: { id: string; status: ApplicationStatusValue } | null;
  /** Calendar overlaps for the signed-in worker (P1 conflict engine). */
  conflicts: CalendarConflictItem[];
  bufferWarnings: CalendarConflictItem[];
  canApply: boolean;
  applyBlockReason: "JOB_NOT_OPEN" | "JOB_STARTED" | "ALREADY_APPLIED" | "NOT_WORKER" | null;
}

export interface EmployerJobDto extends JobSummaryDto {
  description: string;
  instructions: string | null;
  counts: { pending: number; accepted: number; rejected: number; withdrawn: number };
  /** Attendance progress of accepted workers (employer Attendance view). */
  attendance: { notStarted: number; checkedIn: number; awaitingVerification: number; verified: number; flagged: number };
}

export interface ApplicantDto {
  applicationId: string;
  status: ApplicationStatusValue;
  appliedAt: string;
  attendanceStatus: string | null;
  attendanceId: string | null;
  worker: {
    id: string;
    fullName: string;
    headline: string | null;
    bio: string | null;
    skills: string[];
    languages: string[];
    comCardUrl: string | null;
    passportPath: string | null;
    averageRating: number | null;
    totalReviews: number;
    completedShifts: number;
  };
  whatsappUrl: string | null;
  conflicts: CalendarConflictItem[];
  cancelRequest: ApplicationCancelRequestDto | null;
}

export interface WorkerApplicationDto {
  id: string;
  status: ApplicationStatusValue;
  appliedAt: string;
  attendanceStatus: string | null;
  attendanceId: string | null;
  canWithdraw: boolean;
  cancelRequest: ApplicationCancelRequestDto | null;
  job: JobSummaryDto;
}

export interface EmployerProfileDto {
  id: string;
  fullName: string;
  email: string;
  companyName: string;
  description: string | null;
  industry: string | null;
  phone: string | null;
  website: string | null;
}

import { z } from "zod";

export const jobCaptureSourceSchema = z.enum(["WHATSAPP", "TELEGRAM", "OTHER"]);
export const payUnitSchema = z.enum(["HOURLY", "DAILY", "TOTAL"]);
export type PayUnitValue = z.infer<typeof payUnitSchema>;
export const commitmentStatusSchema = z.enum([
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "CONFLICTED",
  "CANCELLED",
  "COMPLETED",
]);

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.");

export const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:mm (24h) format.");

export function buildMytDateTime(jobDate: string, time: string): Date {
  return new Date(`${jobDate}T${time}:00+08:00`);
}

export function buildMytShiftRange(
  jobDate: string,
  startTime: string,
  endTime: string
): { startAt: Date; endAt: Date } {
  const startAt = buildMytDateTime(jobDate, startTime);
  let endAt = buildMytDateTime(jobDate, endTime);
  if (
    !Number.isNaN(startAt.getTime()) &&
    !Number.isNaN(endAt.getTime()) &&
    endAt <= startAt &&
    startTime !== endTime
  ) {
    endAt = new Date(endAt.getTime() + 86_400_000);
  }
  return { startAt, endAt };
}

export const externalJobExtractionSchema = z.object({
  documentType: z
    .literal("EXTERNAL_JOB_COMMITMENT")
    .default("EXTERNAL_JOB_COMMITMENT"),
  jobTitle: z.string().trim().nullable().default(null),
  companyName: z.string().trim().nullable().default(null),
  jobDate: dateStringSchema.nullable().default(null),
  endDate: dateStringSchema.nullable().optional().default(null),
  jobDates: z.array(dateStringSchema).optional().default([]),
  startTime: timeStringSchema.nullable().default(null),
  endTime: timeStringSchema.nullable().default(null),
  venue: z.string().trim().nullable().default(null),
  address: z.string().trim().nullable().default(null),
  hourlyRate: z.number().nonnegative().nullable().default(null),
  totalPayment: z.number().nonnegative().nullable().default(null),
  payUnit: payUnitSchema.nullable().optional().default(null),
  currency: z.string().trim().default("MYR"),
  dressCode: z.string().trim().nullable().default(null),
  reportingInstructions: z.string().trim().nullable().default(null),
  neededPax: z.number().int().positive().nullable().optional().default(null),
  paymentTerm: z.string().trim().nullable().optional().default(null),
  jobScope: z.string().trim().nullable().optional().default(null),
  requiredSkills: z.array(z.string().trim().min(1)).default([]),
  contactPerson: z.string().trim().nullable().default(null),
  contactInformation: z.string().trim().nullable().default(null),
  sourceLanguage: z.array(z.string().trim().min(1)).default([]),
  commitmentStatus: z
    .enum(["PENDING_CONFIRMATION", "CONFIRMED"])
    .default("PENDING_CONFIRMATION"),
  missingFields: z.array(z.string().trim().min(1)).default([]),
  ambiguities: z.array(z.string().trim().min(1)).default([]),
  confidence: z.number().min(0).max(1).default(0),
  requiresUserConfirmation: z.literal(true).default(true),
});

export const scheduleChangeFieldSchema = z.object({
  field: z.string().trim().min(1),
  oldValue: z.string().nullable().default(null),
  newValue: z.string().nullable().default(null),
  evidence: z.string().nullable().default(null),
});

export const scheduleChangeTypeSchema = z.enum([
  "RESCHEDULE",
  "CANCELLATION",
  "VENUE_CHANGE",
  "PAY_CHANGE",
  "INSTRUCTION_CHANGE",
  "NO_CHANGE",
  "UNKNOWN",
]);

export const scheduleChangeDetectionSchema = z.object({
  changeDetected: z.boolean().default(false),
  matchedCommitmentId: z.string().nullable().default(null),
  changedFields: z.array(scheduleChangeFieldSchema).default([]),
  changeType: scheduleChangeTypeSchema.default("NO_CHANGE"),
  confidence: z.number().min(0).max(1).default(0),
  requiresConfirmation: z.boolean().default(true),
});

export const editableCaptureFieldsSchema = z
  .object({
    jobTitle: z.string().trim().max(160).nullable().optional(),
    companyName: z.string().trim().max(160).nullable().optional(),
    venue: z.string().trim().max(240).nullable().optional(),
    jobDate: dateStringSchema.nullable().optional(),
    endDate: dateStringSchema.nullable().optional(),
    jobDates: z.array(dateStringSchema).optional(),
    startTime: timeStringSchema.nullable().optional(),
    endTime: timeStringSchema.nullable().optional(),
    hourlyRate: z
      .number()
      .nonnegative("Hourly rate cannot be negative.")
      .max(10000)
      .nullable()
      .optional(),
    dressCode: z.string().trim().max(240).nullable().optional(),
    reportingInstructions: z.string().trim().max(1000).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.startTime && data.endTime && data.startTime === data.endTime) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time cannot be the same as start time.",
      });
    }
  });

export const createCaptureSchema = editableCaptureFieldsSchema.and(
  z.object({
    source: jobCaptureSourceSchema.default("WHATSAPP"),
    originalText: z.string().trim().max(4000).nullable().optional(),
  })
);

export const updateCaptureSchema = editableCaptureFieldsSchema;

export const confirmCaptureSchema = editableCaptureFieldsSchema.optional();

export const batchCaptureActionSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(20),
  action: z.enum(["confirm", "cancel", "update", "update_and_confirm"]),
  fields: editableCaptureFieldsSchema.optional(),
});

export type BatchCaptureActionInput = z.infer<typeof batchCaptureActionSchema>;

export type JobCaptureSourceValue = z.infer<typeof jobCaptureSourceSchema>;
export type CommitmentStatusValue = z.infer<typeof commitmentStatusSchema>;
export type ExternalJobExtractionResult = z.infer<
  typeof externalJobExtractionSchema
>;
export type ScheduleChangeDetectionResult = z.infer<
  typeof scheduleChangeDetectionSchema
>;
export type EditableCaptureFields = z.infer<typeof editableCaptureFieldsSchema>;
export type CreateCaptureInput = z.infer<typeof createCaptureSchema>;

export interface ScheduleConflictItem {
  id: string;
  source: "MARKETPLACE" | "EXTERNAL_CHAT";
  title: string;
  venue: string | null;
  startAt: string;
  endAt: string;
  status: string;
}

export interface JobCaptureDto {
  id: string;
  workerId: string;
  source: JobCaptureSourceValue;
  originalText: string | null;
  sourceImageUrl: string | null;
  extractedData: ExternalJobExtractionResult | Record<string, unknown>;
  commitmentStatus: CommitmentStatusValue;
  matchedApplicationId: string | null;
  jobTitle: string | null;
  companyName: string | null;
  venue: string | null;
  startAt: string | null;
  endAt: string | null;
  hourlyRate: number | null;
  dressCode: string | null;
  reportingInstructions: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExistingCommitmentSummary {
  id: string;
  title: string | null;
  companyName: string | null;
  venue: string | null;
  startAt: string | null;
  endAt: string | null;
  hourlyRate: number | null;
  dressCode: string | null;
  reportingInstructions: string | null;
}

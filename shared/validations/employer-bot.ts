import { z } from "zod";
import {
  buildMytDateTime,
  dateStringSchema,
  timeStringSchema,
} from "@/shared/validations/capture";

export const employerBotCreateSchema = z.object({
  originalText: z
    .string()
    .trim()
    .min(3, "Please enter a shift description or job blast.")
    .max(4000, "Message must be at most 4000 characters."),
});

export const employerJobUpdateFieldsSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Job title must be at least 2 characters.")
      .max(160)
      .optional(),
    description: z.string().trim().min(1).max(4000).optional(),
    venue: z
      .string()
      .trim()
      .min(2, "Venue must be at least 2 characters.")
      .max(240)
      .optional(),
    jobDate: dateStringSchema.optional(),
    startTime: timeStringSchema.optional(),
    endTime: timeStringSchema.optional(),
    requiredWorkers: z
      .number()
      .int("Required workers must be a whole number.")
      .min(1, "At least 1 worker is required.")
      .max(500)
      .optional(),
    hourlyRate: z.number().nonnegative().max(10000).nullable().optional(),
    totalPayment: z.number().nonnegative().max(100000).nullable().optional(),
    dressCode: z.string().trim().max(240).nullable().optional(),
    instructions: z.string().trim().max(1000).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.jobDate && data.startTime && data.endTime) {
      const start = buildMytDateTime(data.jobDate, data.startTime);
      const end = buildMytDateTime(data.jobDate, data.endTime);
      if (end <= start) {
        ctx.addIssue({
          code: "custom",
          path: ["endTime"],
          message: "End time must be after start time.",
        });
      }
    }
  });

export const employerJobActionSchema = z.object({
  action: z.enum(["update", "publish", "cancel"]),
  fields: employerJobUpdateFieldsSchema.optional(),
});

export type EmployerJobUpdateFields = z.infer<
  typeof employerJobUpdateFieldsSchema
>;
export type EmployerJobActionInput = z.infer<typeof employerJobActionSchema>;

export interface EmployerConfirmedWorkerDto {
  applicationId: string;
  workerName: string;
  attendanceStatus: string;
}

export interface EmployerBotJobDto {
  id: string;
  title: string;
  description: string;
  venue: string;
  startAt: string;
  endAt: string;
  hourlyRate: number | null;
  totalPayment: number | null;
  currency: string;
  requiredWorkers: number;
  dressCode: string | null;
  instructions: string | null;
  status: "DRAFT" | "OPEN" | "CLOSED" | "CANCELLED";
  confirmedWorkers: EmployerConfirmedWorkerDto[];
  createdAt: string;
  updatedAt: string;
}

export interface EmployerBotTelegramDto {
  connected: boolean;
  botUsername: string | null;
  deepLink: string | null;
  linkCommand: string;
}

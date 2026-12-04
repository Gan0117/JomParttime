import { z } from "zod";

export const comCardExperienceItemSchema = z.object({
  role: z.string().trim().nullable().default(null),
  eventName: z.string().trim().nullable().default(null),
  description: z.string().trim().nullable().default(null),
  year: z.string().trim().nullable().default(null),
});

export const comCardExtractionSchema = z.object({
  documentType: z.literal("WORKER_COMCARD").default("WORKER_COMCARD"),
  fullName: z.string().trim().nullable().default(null),
  headline: z.string().trim().nullable().default(null),
  languages: z.array(z.string().trim().min(1)).default([]),
  skills: z.array(z.string().trim().min(1)).default([]),
  heightCm: z.number().min(100).max(250).nullable().default(null),
  weightKg: z.number().min(30).max(250).nullable().default(null),
  experience: z.array(comCardExperienceItemSchema).default([]),
  introduction: z.string().trim().nullable().default(null),
  portfolioReferences: z.array(z.string().trim().min(1)).default([]),
  confidence: z.number().min(0).max(1).default(0),
  requiresUserConfirmation: z.literal(true).default(true),
});

export const updateWorkerProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be at most 100 characters.")
    .optional(),
  headline: z
    .string()
    .trim()
    .max(160, "Headline must be at most 160 characters.")
    .nullable()
    .optional(),
  bio: z
    .string()
    .trim()
    .max(1000, "Bio must be at most 1000 characters.")
    .nullable()
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(
      /^[+]?[0-9\s-]{8,16}$/,
      "Enter a valid Malaysian phone number (e.g., 012-345 6789 or 60123456789)."
    )
    .nullable()
    .optional(),
  languages: z
    .array(z.string().trim().min(1))
    .max(20, "You can list up to 20 languages.")
    .default([]),
  skills: z
    .array(z.string().trim().min(1))
    .max(30, "You can list up to 30 skills.")
    .default([]),
  heightCm: z
    .number()
    .min(100, "Height must be between 100 and 250 cm.")
    .max(250, "Height must be between 100 and 250 cm.")
    .nullable()
    .optional(),
  weightKg: z
    .number()
    .min(30, "Weight must be between 30 and 250 kg.")
    .max(250, "Weight must be between 30 and 250 kg.")
    .nullable()
    .optional(),
  isPassportPublic: z.boolean().optional(),
});

export type ComCardExperienceItem = z.infer<typeof comCardExperienceItemSchema>;
export type ComCardExtractionResult = z.infer<typeof comCardExtractionSchema>;
export type UpdateWorkerProfileInput = z.infer<typeof updateWorkerProfileSchema>;

export interface WorkerProfileDto {
  userId: string;
  workerProfileId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  headline: string | null;
  bio: string | null;
  phone: string | null;
  languages: string[];
  skills: string[];
  heightCm: number | null;
  weightKg: number | null;
  comCardUrl: string | null;
  comCardSignedUrl: string | null;
  passportToken: string;
  isPassportPublic: boolean;
}

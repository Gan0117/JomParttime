import { z } from "zod";

export const userRoleSchema = z.enum(["WORKER", "EMPLOYER"]);

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name must be at most 100 characters."),
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password must be at most 128 characters."),
    role: userRoleSchema,
    companyName: z
      .string()
      .trim()
      .max(120, "Company name must be at most 120 characters.")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "EMPLOYER") {
      if (!data.companyName || data.companyName.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["companyName"],
          message: "Company name is required for employers (min 2 characters).",
        });
      }
    }
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UserRoleValue = z.infer<typeof userRoleSchema>;

export interface AuthUserDto {
  id: string;
  email: string;
  fullName: string;
  role: UserRoleValue;
  avatarUrl: string | null;
  workerProfile: {
    id: string;
    headline: string | null;
    passportToken: string;
    isPassportPublic: boolean;
  } | null;
  employerProfile: {
    id: string;
    companyName: string;
  } | null;
}

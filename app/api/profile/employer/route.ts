import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  getEmployerProfile,
  updateEmployerProfile,
} from "@/backend/services/employer-profile.service";
import { updateEmployerProfileSchema } from "@/shared/validations/job";

export async function GET() {
  try {
    const user = await requireRole("EMPLOYER");
    return ok({ profile: getEmployerProfile(user) });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load employer profile.", 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await requireRole("EMPLOYER");
    const body = await request.json().catch(() => null);
    if (!body) return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);

    const parsed = updateEmployerProfileSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid profile input.",
        400
      );
    }
    const profile = await updateEmployerProfile(user, parsed.data);
    return ok({ profile });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to update employer profile.", 500);
  }
}

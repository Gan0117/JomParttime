import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  getWorkerProfile,
  updateWorkerProfile,
} from "@/backend/services/comcard.service";
import { updateWorkerProfileSchema } from "@/shared/validations/profile";

export async function GET() {
  try {
    const user = await requireRole("WORKER");
    const profile = await getWorkerProfile(user.id);
    return ok({ profile });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to load worker profile.", 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");

    const body = await request.json().catch(() => null);
    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = updateWorkerProfileSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid worker profile input.",
        400
      );
    }

    const profile = await updateWorkerProfile(user.id, parsed.data);
    return ok({ profile });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to update worker profile.", 500);
  }
}

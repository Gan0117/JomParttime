import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  createCapturesBatch,
  listWorkerCaptures,
} from "@/backend/services/capture.service";
import { createCaptureSchema } from "@/shared/validations/capture";

export async function GET() {
  try {
    const user = await requireRole("WORKER");
    const captures = await listWorkerCaptures(user.id);
    return ok({ captures });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to load captures.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    const body = await request.json().catch(() => null);

    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = createCaptureSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid capture input.",
        400
      );
    }

    const captures = await createCapturesBatch(user.id, parsed.data);
    return ok({ capture: captures[0], captures }, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to create capture.", 500);
  }
}

import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { detectConflicts } from "@/backend/services/calendar.service";
import { checkConflictSchema } from "@/shared/validations/calendar";

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    if (!user.workerProfile) {
      return fail("FORBIDDEN", "Worker profile required.", 403);
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = checkConflictSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid conflict check payload.",
        400
      );
    }

    const result = await detectConflicts(
      user.workerProfile.id,
      new Date(parsed.data.startAt),
      new Date(parsed.data.endAt),
      parsed.data.excludeId,
      parsed.data.bufferMinutes
    );

    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to check schedule conflicts.", 500);
  }
}

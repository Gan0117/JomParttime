import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  getWorkerCapture,
  updateCapture,
} from "@/backend/services/capture.service";
import { updateCaptureSchema } from "@/shared/validations/capture";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("WORKER");
    const { id } = await context.params;
    const capture = await getWorkerCapture(user.id, id);
    return ok({ capture });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to load capture.", 500);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("WORKER");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);

    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = updateCaptureSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid capture update input.",
        400
      );
    }

    const capture = await updateCapture(user.id, id, parsed.data);
    return ok({ capture });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to update capture.", 500);
  }
}

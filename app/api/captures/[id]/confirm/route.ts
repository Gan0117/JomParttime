import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { confirmCapture } from "@/backend/services/capture.service";
import { confirmCaptureSchema } from "@/shared/validations/capture";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("WORKER");
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));

    const parsed = confirmCaptureSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid shift confirmation fields.",
        400
      );
    }

    const result = await confirmCapture(user.id, id, parsed.data);
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to confirm capture.", 500);
  }
}

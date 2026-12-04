import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { verifyAttendance } from "@/backend/services/attendance.service";
import { picReviewNoteSchema } from "@/shared/validations/attendance";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("EMPLOYER");
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));

    const parsed = picReviewNoteSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid verification note.",
        400
      );
    }

    const result = await verifyAttendance(user.id, id, parsed.data.note);
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to verify attendance.", 500);
  }
}

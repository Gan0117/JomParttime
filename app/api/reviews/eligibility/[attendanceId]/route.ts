import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { getReviewEligibility } from "@/backend/services/review.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ attendanceId: string }> }
) {
  try {
    const user = await requireRole(["WORKER", "EMPLOYER"]);
    const { attendanceId } = await context.params;
    return ok(await getReviewEligibility(user, attendanceId));
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to check review eligibility.", 500);
  }
}

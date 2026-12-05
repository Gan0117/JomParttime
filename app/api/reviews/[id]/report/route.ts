import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { reportReview } from "@/backend/services/review.service";
import { reportReviewSchema } from "@/shared/validations/review";

/** POST /api/reviews/[id]/report — subject reports a published review for moderation (FR-07.10). */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["WORKER", "EMPLOYER"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = reportReviewSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid report reason.",
        400
      );
    }

    const review = await reportReview(user, id, parsed.data);
    return ok({ review });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    return fail("INTERNAL_ERROR", "Unable to submit review report.", 500);
  }
}

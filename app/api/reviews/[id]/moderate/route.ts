import { NextRequest } from "next/server";
import { AuthError, requireModerator } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { moderateReview } from "@/backend/services/review.service";
import { moderateReviewSchema } from "@/shared/validations/review";

/** PATCH /api/reviews/[id]/moderate — uphold or remove a reported review (FR-07.11). */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const moderator = await requireModerator();
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = moderateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid moderation decision.",
        400
      );
    }

    const review = await moderateReview(moderator, id, parsed.data);
    return ok({ review });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    return fail("INTERNAL_ERROR", "Unable to moderate review.", 500);
  }
}

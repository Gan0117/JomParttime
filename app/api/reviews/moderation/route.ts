import { AuthError, requireModerator } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { listPendingModerationReviews } from "@/backend/services/review.service";

/** GET /api/reviews/moderation — list pending reported reviews (FR-07.11). */
export async function GET() {
  try {
    await requireModerator();
    const items = await listPendingModerationReviews();
    return ok({ items });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    return fail("INTERNAL_ERROR", "Unable to load moderation queue.", 500);
  }
}

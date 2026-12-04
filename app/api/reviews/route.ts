import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { getReviewInbox, submitReview } from "@/backend/services/review.service";
import { submitReviewSchema } from "@/shared/validations/review";

/** GET /api/reviews — the caller's review tasks and received reviews. */
export async function GET() {
  try {
    const user = await requireRole(["WORKER", "EMPLOYER"]);
    return ok(await getReviewInbox(user));
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load reviews.", 500);
  }
}

/** POST /api/reviews — author is always derived from the session. */
export async function POST(request: NextRequest) {
  try {
    const user = await requireRole(["WORKER", "EMPLOYER"]);
    const body = await request.json().catch(() => null);
    if (!body) return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);

    const parsed = submitReviewSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid review.", 400);
    }
    const review = await submitReview(user, parsed.data);
    return ok({ review }, 201);
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to submit review.", 500);
  }
}

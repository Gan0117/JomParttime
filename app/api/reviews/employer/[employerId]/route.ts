import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { listEmployerReviews } from "@/backend/services/review.service";

/** Published worker→employer reviews. */
export async function GET(_request: NextRequest, context: { params: Promise<{ employerId: string }> }) {
  try {
    await requireRole(["WORKER", "EMPLOYER"]);
    const { employerId } = await context.params;
    return ok({ reviews: await listEmployerReviews(employerId) });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load employer reviews.", 500);
  }
}

import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { listWorkerReviews } from "@/backend/services/review.service";

/** Published PIC→worker reviews (eligible reviews only; no contact details). */
export async function GET(_request: NextRequest, context: { params: Promise<{ workerId: string }> }) {
  try {
    await requireRole(["WORKER", "EMPLOYER"]);
    const { workerId } = await context.params;
    return ok({ reviews: await listWorkerReviews(workerId) });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load worker reviews.", 500);
  }
}

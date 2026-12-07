import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import { fail, ok } from "@/backend/http/api-response";
import { listWorkerReviews } from "@/backend/services/review.service";

/**
 * Published PIC→worker reviews (eligible reviews only; no contact details).
 * Visible to the worker themself, to employers the worker applied to, or to
 * anyone when the worker's passport is public with reviews shown.
 */
export async function GET(_request: NextRequest, context: { params: Promise<{ workerId: string }> }) {
  try {
    const user = await requireRole(["WORKER", "EMPLOYER"]);
    const { workerId } = await context.params;

    const isSelf = user.workerProfile?.id === workerId;
    let allowed = isSelf;
    if (!allowed && user.employerProfile) {
      allowed =
        (await prisma.application.count({
          where: { workerId, job: { employerId: user.employerProfile.id } },
        })) > 0;
    }
    if (!allowed) {
      const profile = await prisma.workerProfile.findUnique({
        where: { id: workerId },
        select: { isPassportPublic: true, passportShowReviews: true },
      });
      allowed = Boolean(profile?.isPassportPublic && profile.passportShowReviews);
    }
    if (!allowed) return fail("NOT_FOUND", "Reviews not found.", 404);

    return ok({ reviews: await listWorkerReviews(workerId) });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load worker reviews.", 500);
  }
}

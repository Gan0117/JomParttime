import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { listJobApplicants } from "@/backend/services/job.service";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("EMPLOYER");
    const { id } = await context.params;
    const applicants = await listJobApplicants(user, id);
    return ok({ applicants });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load applications.", 500);
  }
}

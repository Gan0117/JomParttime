import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { listWorkerApplications } from "@/backend/services/job.service";

export async function GET() {
  try {
    const user = await requireRole("WORKER");
    const applications = await listWorkerApplications(user);
    return ok({ applications });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load applications.", 500);
  }
}

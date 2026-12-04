import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { applyToJob } from "@/backend/services/job.service";
import { applyToJobSchema } from "@/shared/validations/job";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole("WORKER");
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));

    const parsed = applyToJobSchema.safeParse(body ?? {});
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid request.", 400);
    }
    const application = await applyToJob(user, id, parsed.data.acknowledgeConflict);
    return ok({ application }, 201);
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to submit application.", 500);
  }
}

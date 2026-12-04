import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { updateApplicationStatus } from "@/backend/services/job.service";
import { updateApplicationStatusSchema } from "@/shared/validations/job";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    // Workers may only WITHDRAW their own application; employers ACCEPT or REJECT
    // applications on jobs they own. Both are enforced in the service.
    const user = await requireRole(["WORKER", "EMPLOYER"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body) return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);

    const parsed = updateApplicationStatusSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid status.", 400);
    }
    const application = await updateApplicationStatus(user, id, parsed.data);
    return ok({ application });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to update application.", 500);
  }
}

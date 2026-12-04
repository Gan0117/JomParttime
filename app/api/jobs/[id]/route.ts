import { NextRequest } from "next/server";
import { AuthError, getCurrentUser, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  closeOrRemoveJob,
  getJobDetailForViewer,
  updateJob,
} from "@/backend/services/job.service";
import { updateJobSchema } from "@/shared/validations/job";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Context) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("UNAUTHORIZED", "Authentication required.", 401);
    const { id } = await context.params;
    const job = await getJobDetailForViewer(id, user);
    return ok({ job });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load job.", 500);
  }
}

export async function PUT(request: NextRequest, context: Context) {
  try {
    const user = await requireRole("EMPLOYER");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body) return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);

    const parsed = updateJobSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid job update.", 400);
    }
    const job = await updateJob(user, id, parsed.data);
    return ok({ job });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to update job.", 500);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  try {
    const user = await requireRole("EMPLOYER");
    const { id } = await context.params;
    const result = await closeOrRemoveJob(user, id);
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to close job.", 500);
  }
}

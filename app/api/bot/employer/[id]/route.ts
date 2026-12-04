import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  deleteEmployerDraftJob,
  updateOrPublishEmployerJob,
} from "@/backend/services/employer-bot.service";
import { employerJobActionSchema } from "@/shared/validations/employer-bot";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("EMPLOYER");
    const { id } = await context.params;
    const body = await request.json().catch(() => null);

    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = employerJobActionSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid employer job update payload.",
        400
      );
    }

    const job = await updateOrPublishEmployerJob(
      user.id,
      id,
      parsed.data.action,
      parsed.data.fields
    );
    return ok({ job });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to update employer job.", 500);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("EMPLOYER");
    const { id } = await context.params;
    const result = await deleteEmployerDraftJob(user.id, id);
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to delete draft job.", 500);
  }
}

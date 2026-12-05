import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  decideApplicationCancellation,
  requestApplicationCancellation,
} from "@/backend/services/job.service";
import {
  decideCancellationSchema,
  requestCancellationSchema,
} from "@/shared/validations/job";

/** POST /api/applications/[id]/cancel-request — request mutual cancellation of an ACCEPTED shift. */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["WORKER", "EMPLOYER"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = requestCancellationSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid cancellation reason.",
        400
      );
    }

    return ok(await requestApplicationCancellation(user, id, parsed.data));
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    return fail("INTERNAL_ERROR", "Unable to request cancellation.", 500);
  }
}

/** PATCH /api/applications/[id]/cancel-request — counterparty approves or declines cancellation. */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["WORKER", "EMPLOYER"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = decideCancellationSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid cancellation decision.",
        400
      );
    }

    return ok(await decideApplicationCancellation(user, id, parsed.data));
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    return fail("INTERNAL_ERROR", "Unable to process cancellation decision.", 500);
  }
}

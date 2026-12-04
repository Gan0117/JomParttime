import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  batchCancelCaptures,
  batchConfirmCaptures,
  batchUpdateCaptures,
} from "@/backend/services/capture.service";
import { batchCaptureActionSchema } from "@/shared/validations/capture";

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    const body = await request.json().catch(() => null);

    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = batchCaptureActionSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid batch capture payload.",
        400
      );
    }

    const { ids, action, fields } = parsed.data;

    if (action === "confirm") {
      const result = await batchConfirmCaptures(user.id, ids);
      return ok(result);
    }

    if (action === "cancel") {
      const result = await batchCancelCaptures(user.id, ids);
      return ok(result);
    }

    const result = await batchUpdateCaptures(
      user.id,
      ids,
      fields ?? {},
      action === "update_and_confirm"
    );
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to update captures right now.", 500);
  }
}

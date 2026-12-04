import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { updatePassportSettings } from "@/backend/services/passport.service";
import { updatePassportSettingsSchema } from "@/shared/validations/passport";

/** PATCH /api/passport/settings — toggle public visibility (FR-08.7). */
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    const body = await request.json().catch(() => null);
    if (!body) return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);

    const parsed = updatePassportSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid settings.", 400);
    }
    return ok(await updatePassportSettings(user, parsed.data));
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to update passport settings.", 500);
  }
}

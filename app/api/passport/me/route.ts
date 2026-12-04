import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { getMyPassport } from "@/backend/services/passport.service";

/** GET /api/passport/me — the signed-in worker's passport, share token and completion. */
export async function GET() {
  try {
    const user = await requireRole("WORKER");
    return ok(await getMyPassport(user));
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load your passport.", 500);
  }
}

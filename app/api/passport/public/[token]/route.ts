import { NextRequest } from "next/server";
import { AuthError } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { getPublicPassport } from "@/backend/services/passport.service";

/** GET /api/passport/public/:token — no auth; returns only the public allowlist, 404 when private. */
export async function GET(_request: NextRequest, context: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await context.params;
    return ok(await getPublicPassport(token));
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load passport.", 500);
  }
}

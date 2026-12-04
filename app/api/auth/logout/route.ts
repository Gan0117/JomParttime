import { AuthError } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { logoutUser } from "@/backend/services/auth.service";

export async function POST() {
  try {
    await logoutUser();
    return ok({ loggedOut: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to sign out right now.", 500);
  }
}

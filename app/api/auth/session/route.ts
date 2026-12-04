import { getCurrentUser } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { toAuthUserDto } from "@/backend/services/auth.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return fail("UNAUTHORIZED", "Not authenticated.", 401);
    }

    return ok({ user: toAuthUserDto(user) });
  } catch {
    return fail("INTERNAL_ERROR", "Unable to verify session.", 500);
  }
}

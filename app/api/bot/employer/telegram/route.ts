import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { unlinkEmployerTelegram } from "@/backend/services/employer-bot.service";

export async function DELETE() {
  try {
    const user = await requireRole("EMPLOYER");
    const result = await unlinkEmployerTelegram(user.id);
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to unlink employer Telegram.", 500);
  }
}

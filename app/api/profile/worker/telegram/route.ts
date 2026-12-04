import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  getWorkerTelegramStatus,
  unlinkWorkerTelegram,
} from "@/backend/services/telegram.service";

export async function GET() {
  try {
    const user = await requireRole("WORKER");
    const status = await getWorkerTelegramStatus(user.id);
    return ok(status);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to load Telegram status.", 500);
  }
}

export async function DELETE() {
  try {
    const user = await requireRole("WORKER");
    const result = await unlinkWorkerTelegram(user.id);
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to unlink Telegram.", 500);
  }
}

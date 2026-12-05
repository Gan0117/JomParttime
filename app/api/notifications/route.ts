import { AuthError, getCurrentUser } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { getNotificationFeed } from "@/backend/services/notification.service";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("UNAUTHENTICATED", "Please sign in.", 401);
    const feed = await getNotificationFeed(user);
    return ok(feed);
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load notifications.", 500);
  }
}

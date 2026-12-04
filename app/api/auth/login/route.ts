import { NextRequest } from "next/server";
import { AuthError } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { loginUser } from "@/backend/services/auth.service";
import { loginSchema } from "@/shared/validations/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid login credentials.",
        400
      );
    }

    const user = await loginUser(parsed.data);
    return ok({ user });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to sign in right now.", 500);
  }
}

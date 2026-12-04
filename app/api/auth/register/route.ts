import { NextRequest } from "next/server";
import { AuthError } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { registerUser } from "@/backend/services/auth.service";
import { registerSchema } from "@/shared/validations/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid registration input.",
        400
      );
    }

    const user = await registerUser(parsed.data);
    return ok({ user }, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to register right now.", 500);
  }
}

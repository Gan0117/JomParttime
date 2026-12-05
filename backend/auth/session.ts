import "server-only";
import { cache } from "react";
import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/backend/db/prisma";
import { createSupabaseServerClient } from "@/backend/supabase/server";

export type CurrentUser = Prisma.UserGetPayload<{
  include: {
    workerProfile: true;
    employerProfile: true;
  };
}>;

export class AuthError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}

const loadCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user: authUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !authUser?.email) {
    return null;
  }

  return prisma.user.findUnique({
    where: { email: authUser.email },
    include: {
      workerProfile: true,
      employerProfile: true,
    },
  });
});

export async function getCurrentUser(): Promise<CurrentUser | null> {
  return loadCurrentUser();
}

export async function requireRole(
  allowedRoles: UserRole | UserRole[]
): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new AuthError("UNAUTHORIZED", "Authentication required.", 401);
  }

  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  if (!roles.includes(user.role)) {
    throw new AuthError(
      "FORBIDDEN",
      "You do not have permission to perform this action.",
      403
    );
  }

  return user;
}

export function isModerator(user: Pick<CurrentUser, "email"> | null): boolean {
  if (!user?.email) {
    return false;
  }

  const raw = process.env.MODERATOR_EMAILS;
  if (!raw) {
    return false;
  }

  const allowed = raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(user.email.toLowerCase());
}

export async function requireModerator(): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new AuthError("UNAUTHORIZED", "Authentication required.", 401);
  }

  if (!isModerator(user)) {
    throw new AuthError(
      "FORBIDDEN",
      "Moderator access required.",
      403
    );
  }

  return user;
}

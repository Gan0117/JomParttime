import "server-only";
import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/backend/db/prisma";
import { AuthError, type CurrentUser } from "@/backend/auth/session";
import { createSupabaseAdminClient } from "@/backend/supabase/admin";
import { createSupabaseServerClient } from "@/backend/supabase/server";
import type {
  AuthUserDto,
  LoginInput,
  RegisterInput,
} from "@/shared/validations/auth";

export function toAuthUserDto(user: CurrentUser): AuthUserDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    avatarUrl: user.avatarUrl,
    workerProfile: user.workerProfile
      ? {
          id: user.workerProfile.id,
          headline: user.workerProfile.headline,
          passportToken: user.workerProfile.passportToken,
          isPassportPublic: user.workerProfile.isPassportPublic,
        }
      : null,
    employerProfile: user.employerProfile
      ? {
          id: user.employerProfile.id,
          companyName: user.employerProfile.companyName,
        }
      : null,
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthUserDto> {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AuthError(
      "CONFLICT",
      "An account with this email already exists.",
      409
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const { data: createdAuth, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        fullName: input.fullName,
        role: input.role,
      },
    });

  if (authError || !createdAuth.user) {
    const message = authError?.message?.toLowerCase() ?? "";
    if (
      message.includes("already") ||
      message.includes("exists") ||
      message.includes("registered")
    ) {
      throw new AuthError(
        "CONFLICT",
        "An account with this email already exists.",
        409
      );
    }

    throw new AuthError(
      "AUTH_PROVIDER_ERROR",
      "Unable to create authentication account.",
      502
    );
  }

  const supabaseUserId = createdAuth.user.id;

  let createdUser: CurrentUser;
  try {
    createdUser = await prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        role: input.role as UserRole,
        ...(input.role === "WORKER"
          ? {
              workerProfile: {
                create: {},
              },
            }
          : {
              employerProfile: {
                create: {
                  companyName: input.companyName!.trim(),
                },
              },
            }),
      },
      include: {
        workerProfile: true,
        employerProfile: true,
      },
    });
  } catch (err) {
    // Rollback Supabase Auth user to prevent orphan state
    await supabaseAdmin.auth.admin.deleteUser(supabaseUserId).catch(() => null);

    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      throw new AuthError(
        "CONFLICT",
        "An account with this email already exists.",
        409
      );
    }

    throw err;
  }

  // Establish SSR session cookie immediately after registration
  const supabaseServer = await createSupabaseServerClient();
  await supabaseServer.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  return toAuthUserDto(createdUser);
}

export async function loginUser(input: LoginInput): Promise<AuthUserDto> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error || !data.user?.email) {
    throw new AuthError("UNAUTHORIZED", "Invalid email or password.", 401);
  }

  const user = await prisma.user.findUnique({
    where: { email: data.user.email },
    include: {
      workerProfile: true,
      employerProfile: true,
    },
  });

  if (!user) {
    throw new AuthError("UNAUTHORIZED", "Account profile not found.", 401);
  }

  return toAuthUserDto(user);
}

export async function logoutUser(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new AuthError("LOGOUT_FAILED", "Unable to sign out right now.", 500);
  }
}

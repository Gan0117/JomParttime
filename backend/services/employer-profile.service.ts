import "server-only";
import { invalidateUserCache, type CurrentUser } from "@/backend/auth/session";
import { assertEmployerProfile } from "@/backend/auth/permissions";
import { prisma } from "@/backend/db/prisma";
import type { EmployerProfileDto, UpdateEmployerProfileInput } from "@/shared/validations/job";

function toDto(
  user: { fullName: string; email: string },
  profile: {
    id: string;
    companyName: string;
    description: string | null;
    industry: string | null;
    phone: string | null;
    website: string | null;
  }
): EmployerProfileDto {
  return {
    id: profile.id,
    fullName: user.fullName,
    email: user.email,
    companyName: profile.companyName,
    description: profile.description,
    industry: profile.industry,
    phone: profile.phone,
    website: profile.website,
  };
}

export function getEmployerProfile(user: CurrentUser): EmployerProfileDto {
  const profile = assertEmployerProfile(user);
  return toDto(user, profile);
}

export async function updateEmployerProfile(
  user: CurrentUser,
  input: UpdateEmployerProfileInput
): Promise<EmployerProfileDto> {
  const profile = assertEmployerProfile(user);

  const [updatedUser, updatedProfile] = await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: input.fullName ? { fullName: input.fullName } : {},
      select: { fullName: true, email: true },
    }),
    prisma.employerProfile.update({
      where: { id: profile.id },
      data: {
        companyName: input.companyName,
        description: input.description ?? null,
        industry: input.industry ?? null,
        phone: input.phone ?? null,
        website: input.website ?? null,
      },
    }),
  ]);

  invalidateUserCache(user.email);
  return toDto(updatedUser, updatedProfile);
}

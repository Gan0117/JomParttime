import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { getEmployerProfile } from "@/backend/services/employer-profile.service";
import { EmployerProfileForm } from "@/frontend/components/marketplace/EmployerProfileForm";

export const dynamic = "force-dynamic";

export default async function EmployerProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "EMPLOYER") redirect("/profile");

  const profile = getEmployerProfile(user);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">Company profile</p>
      <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
        {profile.companyName}
      </h1>
      <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
        Workers see your company name, industry and website on your shift listings.
      </p>
      <div className="mt-6">
        <EmployerProfileForm profile={profile} initialAvatarUrl={user.avatarUrl} />
      </div>
    </main>
  );
}

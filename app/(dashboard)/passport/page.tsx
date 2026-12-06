import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/backend/auth/session";
import { getMyPassport } from "@/backend/services/passport.service";
import { PageBodySkeleton } from "@/frontend/components/layout/PageSkeleton";
import { PassportBody, PassportHeroCard } from "@/frontend/components/passport/PassportView";
import { PassportCompletionCard } from "@/frontend/components/passport/PassportCompletionCard";
import { PassportSettingsCard } from "@/frontend/components/passport/PassportSettingsCard";

export const dynamic = "force-dynamic";

async function PassportContent({ user }: { user: CurrentUser }) {
  const passport = await getMyPassport(user);

  return (
    <>
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <PassportSettingsCard
          isPublic={passport.isPublic}
          visibility={passport.visibility}
          publicPath={passport.publicPath}
        />
        <PassportCompletionCard completion={passport.completion} />
      </div>
      <PassportHeroCard passport={passport} />
      <PassportBody passport={passport} />
    </>
  );
}

export default async function MyPassportPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "WORKER") redirect("/dashboard");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">My Work Passport</p>
      <p className="mt-1.5 mb-6 text-sm text-[#6b7280] sm:text-base">
        Built only from PIC-verified shifts and published employer reviews. This is what people see when you share
        your link.
      </p>
      <Suspense fallback={<PageBodySkeleton variant="dashboard" />}>
        <PassportContent user={user} />
      </Suspense>
    </main>
  );
}

import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/backend/auth/session";
import { getWorkerProfile } from "@/backend/services/comcard.service";
import { PageBodySkeleton } from "@/frontend/components/layout/PageSkeleton";
import { WorkerProfileForm } from "@/frontend/components/profile/WorkerProfileForm";

export const dynamic = "force-dynamic";

async function ProfileContent({ user }: { user: CurrentUser }) {
  const profile = await getWorkerProfile(user.id, user);
  return <WorkerProfileForm initialProfile={profile} />;
}

export default async function WorkerProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "WORKER") {
    redirect("/employer/profile");
  }

  return (
    <main className="min-h-screen bg-white">
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
                WORKER PROFILE &amp; COMCARD
              </p>
              <h1 className="mt-1.5 break-words font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
                {user.fullName}
              </h1>
              <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
                Upload your ComCard for ILMU AI extraction or edit your verified
                worker profile manually.
              </p>
            </div>
            <PageBodySkeleton variant="detail" />
          </div>
        }
      >
        <ProfileContent user={user} />
      </Suspense>
    </main>
  );
}

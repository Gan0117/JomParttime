import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { getWorkerProfile } from "@/backend/services/comcard.service";
import { WorkerProfileForm } from "@/frontend/components/profile/WorkerProfileForm";

export const dynamic = "force-dynamic";

export default async function WorkerProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "WORKER") {
    redirect("/employer/profile");
  }

  const profile = await getWorkerProfile(user.id, user);

  return (
    <main className="min-h-screen bg-white">
      <WorkerProfileForm initialProfile={profile} />
    </main>
  );
}

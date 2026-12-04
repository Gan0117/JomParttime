import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/backend/auth/session";
import { JobForm } from "@/frontend/components/marketplace/JobForm";

export const dynamic = "force-dynamic";

export default async function NewJobPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "EMPLOYER") redirect("/marketplace");

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <Link href="/employer/jobs" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-[#6b7280] hover:text-[#111827]">
        <ArrowLeft className="h-4 w-4" />
        Back to My Jobs
      </Link>
      <h1 className="mt-2 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
        Post a new shift
      </h1>
      <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
        Published shifts appear in the marketplace right away. All times are Malaysia time (MYT).
      </p>
      <div className="mt-6 rounded-2xl border border-[#e5e7eb] p-4 sm:p-6">
        <JobForm />
      </div>
    </main>
  );
}

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { getReviewInbox } from "@/backend/services/review.service";
import { ReviewsWorkspace } from "@/frontend/components/reviews/ReviewsWorkspace";

export const dynamic = "force-dynamic";

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [inbox, params] = await Promise.all([getReviewInbox(user), searchParams]);
  const attendance = typeof params.attendance === "string" ? params.attendance : undefined;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">Post-shift reviews</p>
      <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
        {user.role === "WORKER" ? "Review your employers" : "Review your workers"}
      </h1>
      <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
        Both sides review independently after check-out. Reviews never trigger automatic penalties.
      </p>
      <div className="mt-6">
        <ReviewsWorkspace inbox={inbox} role={user.role} initialAttendanceId={attendance} />
      </div>
    </main>
  );
}

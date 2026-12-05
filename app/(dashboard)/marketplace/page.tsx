import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Briefcase } from "lucide-react";
import { getCurrentUser } from "@/backend/auth/session";
import { listOpenJobs } from "@/backend/services/job.service";
import { PageBodySkeleton } from "@/frontend/components/layout/PageSkeleton";
import { JobCard } from "@/frontend/components/marketplace/JobCard";
import { JobFilters, type JobFilterValues } from "@/frontend/components/marketplace/JobFilters";
import { jobListQuerySchema, type JobListQuery } from "@/shared/validations/job";

export const dynamic = "force-dynamic";

async function MarketplaceResults({ query }: { query: JobListQuery }) {
  const jobs = await listOpenJobs(query);

  return (
    <>
      <p className="mt-6 text-sm text-[#6b7280]">
        <span className="tabular-nums">{jobs.length}</span> {jobs.length === 1 ? "shift" : "shifts"} found
      </p>

      {jobs.length === 0 ? (
        <div className="mt-4 rounded-[20px] border border-[#e5e7eb] p-10 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-[#9ca3af]" />
          <h2 className="mt-3 font-heading text-lg font-semibold text-[#09090b]">No open shifts match</h2>
          <p className="mt-1 text-sm text-[#6b7280]">Try clearing a filter or check back later.</p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} href={`/marketplace/${job.id}`} />
          ))}
        </div>
      )}
    </>
  );
}

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, raw] = await Promise.all([getCurrentUser(), searchParams]);
  if (!user) redirect("/login");

  const filters: JobFilterValues = {};
  for (const key of [
    "q",
    "location",
    "category",
    "date",
    "dateFrom",
    "dateTo",
    "minRate",
    "maxRate",
    "sort",
  ] as const) {
    const value = raw[key];
    if (typeof value === "string" && value.trim()) filters[key] = value.trim();
  }
  const parsed = jobListQuerySchema.safeParse(filters);
  const query = parsed.success ? parsed.data : {};

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">Job marketplace</p>
      <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
        Find your next shift
      </h1>
      <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
        Open part-time shifts across Malaysia. All times in MYT.
      </p>

      <div className="mt-6">
        <JobFilters initial={filters} />
        {!parsed.success ? (
          <p className="mt-2 text-sm text-[#b91c1c]">
            {parsed.error.issues[0]?.message ?? "Some filters are invalid and were ignored."}
          </p>
        ) : null}
      </div>

      <Suspense
        key={JSON.stringify(query)}
        fallback={
          <div className="mt-6">
            <PageBodySkeleton variant="grid" />
          </div>
        }
      >
        <MarketplaceResults query={query} />
      </Suspense>
    </main>
  );
}

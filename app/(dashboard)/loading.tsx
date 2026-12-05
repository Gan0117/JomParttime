import { Skeleton } from "@/frontend/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="space-y-2">
        <Skeleton className="h-5 w-32 rounded-full bg-[#f3f4f6]" />
        <Skeleton className="h-8 w-64 rounded-lg bg-[#f3f4f6]" />
        <Skeleton className="h-4 w-80 max-w-full rounded-md bg-[#f3f4f6]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#e5e7eb] bg-white p-5"
          >
            <Skeleton className="h-3.5 w-24 rounded bg-[#f3f4f6]" />
            <Skeleton className="mt-3 h-8 w-16 rounded-md bg-[#f3f4f6]" />
            <Skeleton className="mt-2 h-3 w-32 rounded bg-[#f3f4f6]" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#e5e7eb] bg-white p-5 sm:p-6"
          >
            <Skeleton className="h-5 w-44 rounded bg-[#f3f4f6]" />
            <div className="mt-4 space-y-3">
              <Skeleton className="h-16 w-full rounded-xl bg-[#f3f4f6]" />
              <Skeleton className="h-16 w-full rounded-xl bg-[#f3f4f6]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import { Skeleton } from "@/frontend/components/ui/skeleton";

export default function BotLoading() {
  return (
    <div
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Loading JomParttime Bot"
    >
      <div className="space-y-2">
        <Skeleton className="h-5 w-40 rounded-full bg-[#f3f4f6]" />
        <Skeleton className="h-8 w-64 rounded-lg bg-[#f3f4f6]" />
        <Skeleton className="h-4 w-96 max-w-full rounded-md bg-[#f3f4f6]" />
      </div>

      <div className="rounded-2xl border border-[#e5e7eb] bg-white p-5 sm:p-6">
        <Skeleton className="h-5 w-48 rounded bg-[#f3f4f6]" />
        <Skeleton className="mt-3 h-4 w-72 max-w-full rounded bg-[#f3f4f6]" />
        <Skeleton className="mt-4 h-11 w-44 rounded-full bg-[#f3f4f6]" />
      </div>

      <div className="rounded-2xl border border-[#e5e7eb] bg-white p-5 sm:p-6">
        <Skeleton className="h-5 w-36 rounded bg-[#f3f4f6]" />
        <Skeleton className="mt-4 h-28 w-full rounded-xl bg-[#f3f4f6]" />
        <Skeleton className="mt-4 h-11 w-40 rounded-full bg-[#f3f4f6]" />
      </div>
    </div>
  );
}

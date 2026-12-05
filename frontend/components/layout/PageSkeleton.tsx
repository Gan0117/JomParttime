import { Skeleton } from "@/frontend/components/ui/skeleton";

export type PageSkeletonVariant = "dashboard" | "grid" | "list" | "detail";

export function PageBodySkeleton({
  variant = "dashboard",
}: {
  variant?: PageSkeletonVariant;
}) {
  if (variant === "grid") {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading content">
        <Skeleton className="h-4 w-28 rounded bg-[#f3f4f6]" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="rounded-[20px] border border-[#e5e7eb] bg-white p-5"
            >
              <Skeleton className="h-4 w-24 rounded-full bg-[#f3f4f6]" />
              <Skeleton className="mt-3 h-5 w-48 rounded bg-[#f3f4f6]" />
              <Skeleton className="mt-2 h-3.5 w-36 rounded bg-[#f3f4f6]" />
              <div className="mt-4 flex items-center justify-between">
                <Skeleton className="h-4 w-20 rounded bg-[#f3f4f6]" />
                <Skeleton className="h-8 w-24 rounded-full bg-[#f3f4f6]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading content">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <Skeleton className="h-5 w-52 rounded bg-[#f3f4f6]" />
                <Skeleton className="h-3.5 w-36 rounded bg-[#f3f4f6]" />
                <Skeleton className="h-3.5 w-64 max-w-full rounded bg-[#f3f4f6]" />
              </div>
              <Skeleton className="h-10 w-36 rounded-full bg-[#f3f4f6]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div
        className="grid gap-6 lg:grid-cols-[1fr_320px]"
        aria-busy="true"
        aria-label="Loading content"
      >
        <div className="space-y-4">
          <div className="rounded-[20px] border border-[#e5e7eb] bg-white p-6">
            <Skeleton className="h-5 w-40 rounded bg-[#f3f4f6]" />
            <div className="mt-4 space-y-2.5">
              <Skeleton className="h-4 w-full rounded bg-[#f3f4f6]" />
              <Skeleton className="h-4 w-5/6 rounded bg-[#f3f4f6]" />
              <Skeleton className="h-4 w-2/3 rounded bg-[#f3f4f6]" />
            </div>
          </div>
          <div className="rounded-[20px] border border-[#e5e7eb] bg-white p-6">
            <Skeleton className="h-5 w-36 rounded bg-[#f3f4f6]" />
            <Skeleton className="mt-4 h-24 w-full rounded-xl bg-[#f3f4f6]" />
          </div>
        </div>
        <div className="rounded-[20px] border border-[#e5e7eb] bg-white p-6">
          <Skeleton className="h-4 w-28 rounded bg-[#f3f4f6]" />
          <Skeleton className="mt-3 h-8 w-32 rounded bg-[#f3f4f6]" />
          <Skeleton className="mt-5 h-11 w-full rounded-full bg-[#f3f4f6]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading content">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-[20px] border border-[#e5e7eb] bg-white p-5"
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
            className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6"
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

export function PageSkeleton({
  variant = "dashboard",
  maxWidth = "max-w-6xl",
}: {
  variant?: PageSkeletonVariant;
  maxWidth?: string;
}) {
  return (
    <div
      className={`mx-auto ${maxWidth} space-y-6 px-4 py-8 sm:px-6 lg:px-8`}
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-28 rounded-full bg-[#f3f4f6]" />
        <Skeleton className="h-8 w-64 rounded-lg bg-[#f3f4f6]" />
        <Skeleton className="h-4 w-80 max-w-full rounded-md bg-[#f3f4f6]" />
      </div>

      <PageBodySkeleton variant={variant} />
    </div>
  );
}

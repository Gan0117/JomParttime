import { PageBodySkeleton } from "@/frontend/components/layout/PageSkeleton";

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageBodySkeleton />
    </main>
  );
}

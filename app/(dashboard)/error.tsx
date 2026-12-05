"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard route error:", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-[#e5e7eb] bg-white p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fef2f2] text-[#dc2626]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-heading text-xl font-bold text-[#09090b]">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-[#6b7280]">
          We couldn&apos;t load this view right now. Please try again or return to your dashboard.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
          >
            Try Again
          </button>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

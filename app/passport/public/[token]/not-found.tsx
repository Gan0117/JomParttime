import Link from "next/link";
import { Lock } from "lucide-react";
import { BrandMark } from "@/frontend/components/layout/BrandMark";

export default function PassportNotFound() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-[#e5e7eb]">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6 lg:px-8">
          <BrandMark />
        </div>
      </header>
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <Lock className="mx-auto h-10 w-10 text-[#9ca3af]" />
        <h1 className="mt-4 font-heading text-2xl font-bold text-[#09090b]">Passport not available</h1>
        <p className="mt-2 text-sm text-[#6b7280]">
          This Work Passport is private or the link is incorrect. Ask the worker for an updated link.
        </p>
        <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full border border-[#e5e7eb] px-5 text-sm font-medium">
          Back to JomParttime
        </Link>
      </main>
    </div>
  );
}

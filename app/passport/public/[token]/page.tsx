import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AuthError } from "@/backend/auth/session";
import { getPublicPassport } from "@/backend/services/passport.service";
import { BrandMark } from "@/frontend/components/layout/BrandMark";
import { PassportBody, PassportHeroCard } from "@/frontend/components/passport/PassportView";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

const getCachedPublicPassport = cache((token: string) => getPublicPassport(token));

async function loadPassport(token: string) {
  return getCachedPublicPassport(token).catch((error: unknown) => {
    if (error instanceof AuthError && error.status === 404) notFound();
    throw error;
  });
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { token } = await params;
  const passport = await getCachedPublicPassport(token).catch(() => null);
  if (!passport) return { title: "Work Passport · JomParttime", robots: { index: false } };
  return {
    title: `${passport.worker.name} · Work Passport · JomParttime`,
    description: `${passport.reputation.completedShifts} verified shifts, ${passport.reputation.verifiedHours} verified hours on JomParttime.`,
    robots: { index: false },
  };
}

export default async function PublicPassportPage({ params }: Params) {
  const { token } = await params;
  const passport = await loadPassport(token);

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-[#e5e7eb]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandMark />
          <Link
            href="/register"
            className="inline-flex h-11 items-center rounded-full bg-[#1d4ed8] px-4 text-sm font-semibold text-white"
          >
            Get Started
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <PassportHeroCard passport={passport} />
        <PassportBody passport={passport} />
      </main>
    </div>
  );
}

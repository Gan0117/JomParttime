"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const LandingAuthContext = createContext(false);

export function LandingAuthProvider({ children }: { children: React.ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/auth/session", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const body = (await res.json()) as { success?: boolean; data?: { user?: unknown } };
        if (body?.success && body?.data?.user) {
          setSignedIn(true);
        }
      })
      .catch(() => {
        // Public landing page ignores auth check errors.
      });

    return () => controller.abort();
  }, []);

  return (
    <LandingAuthContext.Provider value={signedIn}>
      {children}
    </LandingAuthContext.Provider>
  );
}

export function LandingHeaderActions() {
  const signedIn = useContext(LandingAuthContext);
  const primaryCta = signedIn
    ? { href: "/dashboard", label: "Go to Dashboard" }
    : { href: "/register", label: "Get Started" };

  return (
    <div className="ml-auto flex items-center gap-2">
      {signedIn ? null : (
        <Link
          href="/login"
          className="inline-flex h-[38px] min-w-[44px] items-center whitespace-nowrap rounded-full border border-[#e5e7eb] bg-white px-3 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6] sm:px-4"
        >
          Sign In
        </Link>
      )}
      <Link
        href={primaryCta.href}
        className="inline-flex h-[38px] items-center whitespace-nowrap rounded-full bg-[#1d4ed8] px-3 text-sm font-semibold text-white hover:bg-[#1e40af] sm:px-4"
      >
        {primaryCta.label}
      </Link>
    </div>
  );
}

export function LandingHeroActions() {
  const signedIn = useContext(LandingAuthContext);
  const primaryCta = signedIn
    ? { href: "/dashboard", label: "Go to Dashboard" }
    : { href: "/register", label: "Get Started" };

  return (
    <div className="mt-7 flex flex-col gap-3 sm:flex-row">
      <Link
        href={primaryCta.href}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1d4ed8] px-6 text-sm font-semibold text-white hover:bg-[#1e40af]"
      >
        {primaryCta.label}
        <ArrowRight className="h-4 w-4" />
      </Link>
      {signedIn ? null : (
        <Link
          href="/login"
          className="inline-flex h-12 items-center justify-center rounded-full border border-[#d1d5db] bg-white px-6 text-sm font-semibold text-[#09090b] hover:bg-[#f3f4f6]"
        >
          I already have an account
        </Link>
      )}
    </div>
  );
}

export function LandingClosingCta() {
  const signedIn = useContext(LandingAuthContext);
  const primaryCta = signedIn
    ? { href: "/dashboard", label: "Go to Dashboard" }
    : { href: "/register", label: "Get Started" };

  return (
    <Link
      href={primaryCta.href}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#09090b] px-6 text-sm font-semibold text-white hover:bg-[#18181b] sm:w-auto"
    >
      {primaryCta.label}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

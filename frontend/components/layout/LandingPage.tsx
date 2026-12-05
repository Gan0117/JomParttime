import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Camera,
  IdCard,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { BrandMark } from "@/frontend/components/layout/BrandMark";

interface LandingPageProps {
  /** When set, the visitor is signed in and CTAs point into the app. */
  signedInName?: string | null;
}

const VALUE_LOOP = [
  {
    step: "01",
    title: "Discover",
    icon: Briefcase,
    body: "Browse open part-time shifts from verified employers, with pay, venue and time up front.",
  },
  {
    step: "02",
    title: "Capture with ILMU AI",
    icon: Sparkles,
    body: "Paste a WhatsApp or Telegram job message in English, BM, Manglish or Chinese. ILMU AI turns it into a shift for you to confirm.",
  },
  {
    step: "03",
    title: "Verify",
    icon: Camera,
    body: "Check in and out with a live camera photo. The server watermarks it with time, venue and an evidence ID, then your PIC verifies.",
  },
  {
    step: "04",
    title: "Work Passport",
    icon: IdCard,
    body: "Verified shifts, hours and mutual reviews build a shareable Work Passport you can send to your next employer.",
  },
] as const;

const EXTRACTED_FIELDS = [
  ["Date", "Tomorrow"],
  ["Time", "10:00 – 18:00 MYT"],
  ["Venue", "Mid Valley"],
  ["Pay", "RM13/hr"],
  ["Dress code", "Black tee"],
] as const;

function EyebrowLabel({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p
      className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${
        dark ? "text-[#d4d4d8]" : "text-[#6b7280]"
      }`}
    >
      {children}
    </p>
  );
}

export function LandingPage({ signedInName }: LandingPageProps) {
  const signedIn = Boolean(signedInName);
  const primaryCta = signedIn
    ? { href: "/dashboard", label: "Go to Dashboard" }
    : { href: "/register", label: "Get Started" };

  return (
    <div className="min-h-screen bg-white">
      {/* Public header */}
      <header className="sticky top-0 z-40 border-b border-[#e5e7eb] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <BrandMark />
          <nav aria-label="Sections" className="hidden flex-1 items-center gap-1 md:flex">
            <a href="#how-it-works" className="rounded-full px-3 py-2 text-sm font-medium text-[#6b7280] hover:text-[#111827]">
              How it works
            </a>
            <a href="#for-employers" className="rounded-full px-3 py-2 text-sm font-medium text-[#6b7280] hover:text-[#111827]">
              For employers
            </a>
            <a href="#trust" className="rounded-full px-3 py-2 text-sm font-medium text-[#6b7280] hover:text-[#111827]">
              Trust &amp; evidence
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {signedIn ? null : (
              <Link
                href="/login"
                className="inline-flex h-[38px] min-w-[44px] items-center whitespace-nowrap rounded-full border border-[#e5e7eb] bg-white px-3 text-sm sm:px-4 font-medium text-[#111827] hover:bg-[#f3f4f6]"
              >
                Sign In
              </Link>
            )}
            <Link
              href={primaryCta.href}
              className="inline-flex h-[38px] items-center whitespace-nowrap rounded-full bg-[#1d4ed8] px-3 text-sm sm:px-4 font-semibold text-white hover:bg-[#1e40af]"
            >
              {primaryCta.label}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero — obsidian showcase */}
        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10 lg:px-8">
          <div className="grid gap-8 overflow-hidden rounded-[20px] bg-[#09090b] p-6 sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:p-12">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#27272a] bg-[#18181b] px-3 py-1 text-xs font-medium text-[#d4d4d8]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                LinkedIn for Part-Timers in Malaysia
              </span>
              <h1 className="mt-5 font-heading text-[32px] font-bold leading-[38px] tracking-[-0.03em] text-white sm:text-[44px] sm:leading-[48px]">
                Your Work. Your Word.{" "}
                <span className="text-[#818cf8]">Your Reputation.</span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-6 text-[#d4d4d8]">
                Find shifts, capture WhatsApp and Telegram job offers with ILMU AI,
                prove attendance with live-camera evidence, and turn every verified
                shift into a Work Passport employers can trust.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={primaryCta.href}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#09090b] hover:bg-[#f3f4f6]"
                >
                  {primaryCta.label}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {signedIn ? null : (
                  <Link
                    href="/login"
                    className="inline-flex h-12 items-center justify-center rounded-full border border-[#27272a] px-6 text-sm font-semibold text-white hover:bg-[#18181b]"
                  >
                    I already have an account
                  </Link>
                )}
              </div>
            </div>

            {/* ILMU AI extraction example */}
            <div className="rounded-[20px] border border-[#27272a] bg-[#18181b] p-5">
              <div className="flex items-center justify-between">
                <EyebrowLabel dark>Example · JomParttime Bot</EyebrowLabel>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#6d6ce8]/15 px-2 py-0.5 text-[11px] font-medium text-[#a5b4fc]">
                  <Sparkles className="h-3 w-3" />
                  ILMU AI
                </span>
              </div>
              <div className="mt-4 flex items-start gap-2">
                <MessageSquareText className="mt-1 h-4 w-4 shrink-0 text-[#a1a1aa]" />
                <p className="rounded-2xl rounded-tl-md bg-[#27272a] px-3.5 py-2.5 text-sm text-[#f9fafb]">
                  esok 10am-6pm Mid Valley confirm ah, RM13/hr, black tee
                </p>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2">
                {EXTRACTED_FIELDS.map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-[#27272a] bg-[#09090b] px-3 py-2">
                    <dt className="text-[11px] uppercase tracking-[0.08em] text-[#a1a1aa]">{label}</dt>
                    <dd className="mt-0.5 text-sm font-medium tabular-nums text-white">{value}</dd>
                  </div>
                ))}
                <div className="rounded-xl border border-[#fde68a]/30 bg-[#d97706]/10 px-3 py-2">
                  <dt className="text-[11px] uppercase tracking-[0.08em] text-[#fbbf24]">Status</dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#fde68a]">Needs your confirm</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* 4-step value loop */}
        <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <EyebrowLabel>How it works</EyebrowLabel>
          <h2 className="mt-2 font-heading text-[20px] font-bold tracking-[-0.02em] text-[#09090b] sm:text-2xl">
            From job blast to verified reputation
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUE_LOOP.map((item) => {
              const Icon = item.icon;
              const isAi = item.title.includes("ILMU");
              return (
                <li key={item.step} className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span
                      className={`grid h-10 w-10 place-items-center rounded-xl ${
                        isAi ? "bg-[#eef2ff] text-[#4338ca]" : "bg-[#eff6ff] text-[#1d4ed8]"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-xs font-medium text-[#6b7280]">{item.step}</span>
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-[#111827]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-[22px] text-[#374151]">{item.body}</p>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Audiences */}
        <section id="for-employers" className="scroll-mt-20 border-y border-[#f0f1f4] bg-[#fafafa]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-2 lg:px-8">
            <div className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eff6ff] text-[#1d4ed8]">
                <Users className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-heading text-lg font-semibold text-[#111827]">For students &amp; part-timers</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#374151]">
                <li>Upload your ComCard and let ILMU AI fill in your profile. You confirm every field.</li>
                <li>One calendar for marketplace and WhatsApp shifts, with clash warnings before you commit.</li>
                <li>A public Work Passport of verified shifts, hours and endorsements like Punctual and Zero FFK.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-6">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eff6ff] text-[#1d4ed8]">
                <Briefcase className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-heading text-lg font-semibold text-[#111827]">For employers &amp; PICs</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#374151]">
                <li>Publish shifts, review applicants&apos; ComCards and passports, and accept in one tap.</li>
                <li>See watermarked check-in and check-out photos and verify attendance per shift.</li>
                <li>Review workers after each shift, and get reviewed back on payment and briefing.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section id="trust" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <EyebrowLabel>Trust &amp; evidence</EyebrowLabel>
          <h2 className="mt-2 font-heading text-[20px] font-bold tracking-[-0.02em] text-[#09090b] sm:text-2xl">
            Evidence and people decide, not algorithms
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#6b7280] sm:text-base">
            JomParttime has no automated FFK penalty points, auto-bans or hidden trust scores.
            Reputation comes only from verified work and mutual feedback.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                icon: Camera,
                title: "Live-camera attendance",
                body: "Fresh photos at check-in and check-out, server-timestamped in MYT and watermarked. No gallery uploads.",
              },
              {
                icon: ShieldCheck,
                title: "Human PIC verification",
                body: "Your PIC confirms each shift. Only verified shifts count toward your passport.",
              },
              {
                icon: Star,
                title: "Two-way reviews",
                body: "Workers and employers rate each other after every shift, independently.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-6">
                  <Icon className="h-5 w-5 text-[#16a34a]" />
                  <h3 className="mt-3 font-heading text-base font-semibold text-[#111827]">{item.title}</h3>
                  <p className="mt-1 text-sm leading-[22px] text-[#374151]">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start gap-5 rounded-[20px] border border-[#e5e7eb] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-1 text-xs font-medium text-[#15803d]">
                <BadgeCheck className="h-3.5 w-3.5" />
                Verified on JomParttime
              </span>
              <h2 className="mt-3 font-heading text-[20px] font-bold tracking-[-0.02em] text-[#09090b] sm:text-2xl">
                Start building your Work Passport today
              </h2>
            </div>
            <Link
              href={primaryCta.href}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#09090b] px-6 text-sm font-semibold text-white hover:bg-[#18181b] sm:w-auto"
            >
              {primaryCta.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e5e7eb]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-[#6b7280] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© 2026 JomParttime · Made for Malaysia&apos;s part-time community</span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-[#6d6ce8]" />
            AI by YTL AI Labs ILMU
          </span>
        </div>
      </footer>
    </div>
  );
}

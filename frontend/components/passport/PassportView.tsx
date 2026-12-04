import { BadgeCheck, Briefcase, Clock, Languages, Star, Wrench } from "lucide-react";
import { StarRating } from "@/frontend/components/reviews/StarRating";
import { formatMytDate } from "@/frontend/components/marketplace/format";
import type { PublicPassportDto } from "@/shared/validations/passport";

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">{children}</p>;
}

/** Hero identity card (obsidian showcase, DESIGN.md §Public Work Passport). */
export function PassportHeroCard({ passport }: { passport: PublicPassportDto }) {
  const { worker, reputation } = passport;
  const stats = [
    { icon: Briefcase, label: "Verified shifts", value: reputation.completedShifts.toString() },
    { icon: Clock, label: "Verified hours", value: reputation.verifiedHours.toFixed(1) },
    {
      icon: Star,
      label: `${reputation.totalReviews} review${reputation.totalReviews === 1 ? "" : "s"}`,
      value: reputation.averageRating !== null ? reputation.averageRating.toFixed(1) : "—",
    },
  ];

  return (
    <section className="rounded-[20px] bg-[#09090b] p-6 text-white sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {worker.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatar may be any Supabase public URL
          <img
            src={worker.avatarUrl}
            alt=""
            className="h-20 w-20 shrink-0 rounded-full object-cover ring-4 ring-white/10"
          />
        ) : (
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-[#1d4ed8] font-heading text-2xl font-bold ring-4 ring-white/10">
            {initials(worker.name)}
          </div>
        )}
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#a5b4fc]">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified on JomParttime
          </span>
          <h1 className="mt-2 font-heading text-2xl font-bold tracking-[-0.025em] sm:text-[32px] sm:leading-[38px]">
            {worker.name}
          </h1>
          <p className="mt-1 text-sm text-white/70 sm:text-base">{worker.headline ?? "Part-time professional"}</p>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label}>
            <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
              <Icon className="h-3.5 w-3.5" />
              {label}
            </dt>
            <dd className="mt-1 font-heading text-2xl font-bold tabular-nums sm:text-[28px]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ChipList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-[#9ca3af]">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item} className="rounded-md bg-[#f3f4f6] px-2.5 py-1 text-[13px] font-medium text-[#374151]">
          {item}
        </span>
      ))}
    </div>
  );
}

/** Everything below the hero: summary, reputation, verified history. */
export function PassportBody({ passport }: { passport: PublicPassportDto }) {
  const { worker, endorsements, categories, history, recentReviews } = passport;

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {worker.bio ? (
          <section className="rounded-2xl border border-[#e5e7eb] p-5">
            <Eyebrow>About</Eyebrow>
            <p className="mt-2 whitespace-pre-line text-sm leading-[22px] text-[#374151]">{worker.bio}</p>
          </section>
        ) : null}

        <section className="rounded-2xl border border-[#e5e7eb] p-5">
          <Eyebrow>Verified shift history</Eyebrow>
          {history.length ? (
            <ol className="mt-3 divide-y divide-[#e5e7eb]">
              {history.map((item, index) => (
                <li key={`${item.shiftDate}-${index}`} className="flex items-start gap-3 py-3">
                  <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#dcfce7]">
                    <BadgeCheck className="h-3.5 w-3.5 text-[#15803d]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#111827]">{item.jobTitle}</p>
                    <p className="text-[13px] text-[#6b7280]">
                      {item.companyName}
                      {item.category ? ` · ${item.category}` : ""}
                    </p>
                  </div>
                  <div className="text-right text-[13px] tabular-nums text-[#6b7280]">
                    <p>{formatMytDate(item.shiftDate)}</p>
                    {item.hours !== null ? <p className="font-medium text-[#111827]">{item.hours.toFixed(1)} h</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-sm text-[#9ca3af]">No verified shifts yet.</p>
          )}
        </section>

        <section className="rounded-2xl border border-[#e5e7eb] p-5">
          <Eyebrow>Employer feedback</Eyebrow>
          {recentReviews.length ? (
            <ul className="mt-3 space-y-4">
              {recentReviews.map((review, index) => (
                <li key={`${review.shiftDate}-${index}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <StarRating value={review.rating} size="sm" />
                    <span className="text-[13px] text-[#6b7280]">
                      {review.companyName} · {formatMytDate(review.shiftDate)}
                    </span>
                  </div>
                  {review.comment ? <p className="mt-1 text-sm text-[#374151]">{review.comment}</p> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[#9ca3af]">No published reviews yet.</p>
          )}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <section className="rounded-[20px] border border-[#e5e7eb] p-5">
          <Eyebrow>Endorsements</Eyebrow>
          {endorsements.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {endorsements.map((item) => (
                <span
                  key={item.tag}
                  className="inline-flex items-center gap-1 rounded-full border border-[#e5e7eb] px-3 py-1 text-[13px] font-medium text-[#111827]"
                >
                  {item.tag}
                  <span className="tabular-nums text-[#9ca3af]">· {item.count}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#9ca3af]">No endorsements yet.</p>
          )}
        </section>
        <section className="space-y-4 rounded-[20px] border border-[#e5e7eb] p-5">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#111827]">
              <Wrench className="h-4 w-4 text-[#6b7280]" /> Skills
            </p>
            <ChipList items={worker.skills} empty="No skills listed." />
          </div>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#111827]">
              <Languages className="h-4 w-4 text-[#6b7280]" /> Languages
            </p>
            <ChipList items={worker.languages} empty="No languages listed." />
          </div>
          {categories.length ? (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#111827]">
                <Briefcase className="h-4 w-4 text-[#6b7280]" /> Experience
              </p>
              <ChipList items={categories.map((item) => `${item.category} · ${item.count}`)} empty="" />
            </div>
          ) : null}
        </section>
        <p className="px-1 text-xs text-[#9ca3af]">
          Member since {formatMytDate(worker.memberSince)}. Shifts and hours count only PIC-verified attendance.
        </p>
      </aside>
    </div>
  );
}

import { BadgeCheck, Briefcase, Clock, Languages, Star, Wrench } from "lucide-react";
import { StarRating } from "@/frontend/components/reviews/StarRating";
import { formatMytDate } from "@/frontend/components/marketplace/format";
import { ColumnChart } from "@/frontend/components/viz/ColumnChart";
import { ExperienceNetwork } from "@/frontend/components/viz/ExperienceNetwork";
import { HBarList } from "@/frontend/components/viz/HBarList";
import { RingGauge } from "@/frontend/components/viz/RingGauge";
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
  return <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">{children}</p>;
}

/** Hero identity card (obsidian showcase, DESIGN.md §Public Work Passport) with reputation ring. */
export function PassportHeroCard({ passport }: { passport: PublicPassportDto }) {
  const { worker, reputation } = passport;
  const stats = [
    { icon: Briefcase, label: "Verified shifts", value: reputation.completedShifts.toString() },
    { icon: Clock, label: "Verified hours", value: reputation.verifiedHours.toFixed(1) },
    { icon: Star, label: "Published reviews", value: reputation.totalReviews.toString() },
  ];

  return (
    <section className="relative overflow-hidden rounded-[20px] border border-[#dbe3f8] bg-[linear-gradient(135deg,#eef2ff_0%,#ffffff_55%,#ffffff_100%)] p-6 text-[#09090b] sm:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(29,78,216,0.10)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_left,black,transparent_75%)]"
      />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {worker.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatar may be any Supabase public URL
            <img src={worker.avatarUrl} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover ring-4 ring-[#dbeafe]" />
          ) : (
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-[#1d4ed8] font-heading text-2xl font-bold text-white ring-4 ring-[#dbeafe]">
              {initials(worker.name)}
            </div>
          )}
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#15803d]">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified on JomParttime
            </span>
            <h1 className="mt-2 break-words font-heading text-2xl font-bold tracking-[-0.025em] sm:text-[32px] sm:leading-[38px]">{worker.name}</h1>
            <p className="mt-1 break-words text-sm text-[#4b5563] sm:text-base">{worker.headline ?? "Part-time professional"}</p>
          </div>
        </div>
        <figure className="flex flex-col items-center gap-1.5">
          <RingGauge
            parts={[{ value: (reputation.averageRating ?? 0) / 5, color: "#f59e0b" }]}
            center={reputation.averageRating !== null ? reputation.averageRating.toFixed(1) : "—"}
            caption="out of 5"
            size={104}
            label={`Average employer rating ${reputation.averageRating ?? "not yet rated"} out of 5`}
          />
          <figcaption className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6b7280]">Employer rating</figcaption>
        </figure>
      </div>
      <dl className="relative mt-6 grid grid-cols-3 gap-2 border-t border-[#e5e7eb] pt-5 sm:gap-3">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="flex min-h-[2.5em] items-start gap-1.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.06em] text-[#4b5563] sm:min-h-0 sm:items-center sm:text-[11px] sm:tracking-[0.08em]">
              <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
              <span className="sm:truncate">{label}</span>
            </dt>
            <dd className="mt-1 font-heading text-2xl font-bold tabular-nums sm:text-[28px]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function ChipList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-[#6b7280]">{empty}</p>;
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

/** Everything below the hero: experience map, charts, reputation, verified history. */
export function PassportBody({ passport }: { passport: PublicPassportDto }) {
  const { worker, endorsements, categories, history, recentReviews, reputation, visibility } = passport;
  const { showSkills, showReviews, showHistory } = visibility;
  const hoursTotal = passport.monthlyHours.reduce((sum, m) => sum + m.value, 0);

  return (
    <div className="mt-6 space-y-6">
      {showHistory ? (
        <section className="rounded-[20px] border border-[#e5e7eb] p-5">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <Eyebrow>Experience network</Eyebrow>
              <p className="mt-1 text-sm text-[#6b7280]">Who {worker.name.split(" ")[0]} has worked for, in which roles. Every link is a PIC-verified shift.</p>
            </div>
          </div>
          <ExperienceNetwork name={worker.name} shifts={passport.networkShifts} />
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {showHistory ? (
            <section className="rounded-2xl border border-[#e5e7eb] p-5">
              <Eyebrow>Verified hours · last 6 months</Eyebrow>
              <p className="mb-4 mt-1 text-[13px] text-[#6b7280]">
                <span className="font-heading text-xl font-bold tabular-nums text-[#09090b]">{hoursTotal.toFixed(1)}</span> hours in this period ·{" "}
                {reputation.verifiedHours.toFixed(1)} all-time
              </p>
              <ColumnChart
                ariaLabel="Verified hours per month"
                data={passport.monthlyHours.map((m) => ({
                  key: m.key,
                  label: m.label,
                  value: m.value,
                  detail: `${m.count} verified shift${m.count === 1 ? "" : "s"}`,
                }))}
                unit="h"
              />
            </section>
          ) : null}

          {worker.bio ? (
            <section className="rounded-2xl border border-[#e5e7eb] p-5">
              <Eyebrow>About</Eyebrow>
              <p className="mt-2 whitespace-pre-line text-sm leading-[22px] text-[#374151]">{worker.bio}</p>
            </section>
          ) : null}

          {showHistory ? (
            <section className="rounded-2xl border border-[#e5e7eb] p-5">
            <Eyebrow>Verified shift history</Eyebrow>
            {history.length ? (
              <ol className="relative mt-4 ml-3 border-l-2 border-[#e5e7eb]">
                {history.map((item, index) => (
                  <li key={`${item.shiftDate}-${index}`} className="relative pb-4 pl-6 last:pb-0">
                    <span className="absolute -left-[13px] top-0 grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-[#dcfce7]">
                      <BadgeCheck className="h-3.5 w-3.5 text-[#15803d]" />
                    </span>
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#111827]">{item.jobTitle}</p>
                        <p className="text-[13px] text-[#6b7280]">
                          {item.companyName}
                          {item.category ? ` · ${item.category}` : ""}
                        </p>
                      </div>
                      <div className="text-right text-[13px] tabular-nums text-[#6b7280]">
                        <p>{formatMytDate(item.shiftDate)}</p>
                        {item.hours !== null ? <p className="font-semibold text-[#111827]">{item.hours.toFixed(1)} h</p> : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-[#9ca3af]">No verified shifts yet.</p>
            )}
            </section>
          ) : null}

          {showReviews ? (
            <section className="rounded-2xl border border-[#e5e7eb] p-5">
              <Eyebrow>Employer feedback</Eyebrow>
              {recentReviews.length ? (
                <ul className="mt-3 space-y-4">
                  {recentReviews.map((review, index) => (
                    <li key={`${review.shiftDate}-${index}`} className="border-l-2 border-[#f59e0b] pl-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <StarRating value={review.rating} size="sm" />
                        <span className="text-[13px] text-[#6b7280]">
                          {review.companyName} · {formatMytDate(review.shiftDate)}
                        </span>
                      </div>
                      {review.comment ? <p className="mt-1 text-sm text-[#374151]">“{review.comment}”</p> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-[#9ca3af]">No published reviews yet.</p>
              )}
            </section>
          ) : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {showReviews ? (
            <>
              <section className="rounded-[20px] border border-[#e5e7eb] p-5">
                <Eyebrow>Endorsements</Eyebrow>
                <div className="mt-3">
                  {endorsements.length ? (
                    <HBarList
                      ariaLabel="Endorsements from employers"
                      rows={endorsements.slice(0, 8).map((item) => ({ label: item.tag, value: item.count, display: `×${item.count}` }))}
                    />
                  ) : (
                    <p className="text-sm text-[#9ca3af]">No endorsements yet.</p>
                  )}
                </div>
              </section>
              <section className="rounded-[20px] border border-[#e5e7eb] p-5">
                <Eyebrow>Rating breakdown</Eyebrow>
                <div className="mt-3">
                  <HBarList
                    ariaLabel="Employer ratings by star"
                    rows={passport.ratingDistribution.map((row) => ({ label: `${row.stars} ★`, value: row.count }))}
                  />
                </div>
              </section>
            </>
          ) : null}
          {showHistory && categories.length ? (
            <section className="rounded-[20px] border border-[#e5e7eb] p-5">
              <Eyebrow>Experience by category</Eyebrow>
              <div className="mt-3">
                <HBarList
                  ariaLabel="Verified shifts by category"
                  rows={categories.map((item) => ({ label: item.category, value: item.count, display: `${item.count} shift${item.count === 1 ? "" : "s"}` }))}
                />
              </div>
            </section>
          ) : null}
          {showSkills ? (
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
            </section>
          ) : null}
          <p className="px-1 text-xs text-[#9ca3af]">
            Member since {formatMytDate(worker.memberSince)}. Shifts and hours count only PIC-verified attendance.
          </p>
        </aside>
      </div>
    </div>
  );
}

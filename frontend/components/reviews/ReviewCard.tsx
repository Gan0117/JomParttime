import { StarRating } from "@/frontend/components/reviews/StarRating";
import { formatMytDate } from "@/frontend/components/marketplace/format";
import type { ReviewDto } from "@/shared/validations/review";

export function ReviewCard({
  review,
  showCounterpart = true,
  actionSlot,
}: {
  review: ReviewDto;
  showCounterpart?: boolean;
  actionSlot?: React.ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <StarRating value={review.rating} size="sm" />
          <p className="mt-1 text-sm font-semibold text-[#111827]">{review.jobTitle}</p>
          <p className="text-xs text-[#6b7280]">
            {showCounterpart ? `${review.counterpartName} · ` : ""}
            {formatMytDate(review.shiftDate)}
          </p>
        </div>
        {actionSlot ? <div className="shrink-0">{actionSlot}</div> : null}
      </div>
      {review.tags.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {review.tags.map((tag) => (
            <span key={tag} className="rounded-md bg-[#f3f4f6] px-2 py-0.5 text-xs font-medium text-[#374151]">
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      {review.comment ? <p className="mt-2 text-sm leading-[22px] text-[#374151]">{review.comment}</p> : null}
    </article>
  );
}

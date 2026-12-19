import { Star } from "lucide-react";
import { countOf } from "@/lib/utils";
import type { CustomerReview } from "@/config/business";

const linkClass = "underline underline-offset-2 hover:text-primary";

/** One real review: the customer's words, then who said it, where and when. */
export const ReviewCard = ({ review }: { review: CustomerReview }) => (
  <figure className="flex h-full flex-col rounded-xl border border-border bg-card p-5">
    {review.rating && (
      <div role="img" aria-label={`${review.rating} out of 5 stars`} className="mb-3 flex gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            aria-hidden="true"
            className={`h-4 w-4 ${i < (review.rating ?? 0) ? "fill-primary text-primary" : "text-border"}`}
          />
        ))}
      </div>
    )}
    <blockquote className="flex-1 text-sm leading-relaxed text-foreground">“{review.text}”</blockquote>
    <figcaption className="mt-4 border-t border-border pt-3">
      <span className="block text-sm font-semibold text-foreground">{review.name}</span>
      <span className="block text-xs text-muted-foreground">
        {review.url ? (
          <a href={review.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {review.source} review
          </a>
        ) : (
          `${review.source} review`
        )}
        , {review.date}
      </span>
    </figcaption>
  </figure>
);

/** An overall rating copied from one review site, always shown with that site's name and the date. */
export const ReviewSummaryLine = ({
  summary,
}: {
  summary: { rating: number; count: number; source: string; url: string; asOf: string };
}) => (
  <p className="text-muted-foreground">
    <span className="font-semibold text-foreground">{summary.rating} out of 5</span> from{" "}
    <a href={summary.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {countOf(summary.count, `${summary.source} review`, `${summary.source} reviews`)}
    </a>
    , as of {summary.asOf}
  </p>
);

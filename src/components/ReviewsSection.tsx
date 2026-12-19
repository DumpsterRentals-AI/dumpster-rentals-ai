import { Link } from "react-router-dom";
import { ReviewCard, ReviewSummaryLine } from "@/components/ReviewCard";
import { reviews, reviewSummary } from "@/config/business";

const SHOWN_ON_HOME = 3;

/**
 * Customer reviews on the home page. It shows only the real reviews listed in
 * `src/config/business.ts`, and nothing at all while that list is empty.
 */
const ReviewsSection = () => {
  if (reviews.length === 0) return null;

  return (
    <section className="bg-surface py-16 md:py-20">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-foreground md:text-3xl">Customer reviews</h2>
          {reviewSummary && (
            <div className="mt-2">
              <ReviewSummaryLine summary={reviewSummary} />
            </div>
          )}
        </div>
        <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-3">
          {reviews.slice(0, SHOWN_ON_HOME).map((review) => (
            <ReviewCard key={`${review.name}-${review.date}-${review.text.slice(0, 24)}`} review={review} />
          ))}
        </div>
        {reviews.length > SHOWN_ON_HOME && (
          <p className="mt-8 text-center">
            <Link to="/reviews" className="text-sm font-semibold text-primary hover:underline">
              Read all {reviews.length} reviews
            </Link>
          </p>
        )}
      </div>
    </section>
  );
};

export default ReviewsSection;

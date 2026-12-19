import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PriceCta from "@/components/PriceCta";
import { ReviewCard, ReviewSummaryLine } from "@/components/ReviewCard";
import { business, leaveReviewUrl, reviews, reviewSummary } from "@/config/business";

/**
 * Customer reviews. Every review and every figure on this page comes from
 * `src/config/business.ts`; while that holds none, the page says so.
 */
const Reviews = () => {
  useEffect(() => {
    document.title = "Customer Reviews | DumpsterRentals.AI";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto max-w-5xl px-4 py-16 md:py-24">
        <h1 className="text-3xl font-bold text-foreground md:text-4xl">Customer reviews</h1>

        {reviews.length > 0 ? (
          <>
            {reviewSummary && (
              <div className="mt-3">
                <ReviewSummaryLine summary={reviewSummary} />
              </div>
            )}
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review) => (
                <ReviewCard key={`${review.name}-${review.date}-${review.text.slice(0, 24)}`} review={review} />
              ))}
            </div>
          </>
        ) : (
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            We haven't published any customer reviews yet. When we do, each one will say where it was posted and
            when, so you can check it for yourself.
          </p>
        )}

        <p className="mt-8 max-w-2xl text-muted-foreground">
          Rented a dumpster from us?{" "}
          {leaveReviewUrl ? (
            <a
              href={leaveReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              Leave a review
            </a>
          ) : (
            <>
              Tell us how it went at{" "}
              <a href={`mailto:${business.mailto}`} className="font-semibold text-primary hover:underline">
                {business.email}
              </a>
            </>
          )}
          .
        </p>

        <PriceCta className="mt-14" />
      </main>
      <Footer />
    </div>
  );
};

export default Reviews;

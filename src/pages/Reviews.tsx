import { useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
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

        <div className="mt-14 flex flex-col items-start justify-between gap-5 rounded-xl border border-border bg-card p-8 md:flex-row md:items-center md:p-10">
          <div>
            <h2 className="text-xl font-bold text-foreground">See what your dumpster would cost</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your delivery address or ZIP code for the price of each size.
            </p>
          </div>
          <Button variant="cta" size="lg" className="w-full shrink-0 sm:w-auto" asChild>
            <Link to="/quote">Check your price</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Reviews;

import { Link } from "react-router-dom";
import { ArrowRight, Ruler } from "lucide-react";

const HeroSection = () => {
  return (
    <section className="py-20 md:py-28 bg-hero">
      <div className="container mx-auto px-4 text-center">
        <p className="mb-3 text-xs md:text-sm font-bold uppercase tracking-[0.18em] text-primary">
          A Modern Dumpster Rental Experience
        </p>
        <h1 className="text-3xl md:text-5xl font-extrabold mb-4 max-w-3xl mx-auto leading-tight text-foreground">
          The easiest way to rent a dumpster for your project.
        </h1>
        <p className="text-base md:text-lg max-w-2xl mx-auto mb-10 text-muted-foreground">
          Tell us what you’re cleaning out and get instant, all-inclusive local pricing in seconds—no phone calls, no
          guesswork, and no surprise fees.
        </p>

        <Link
          to="/quote"
          className="group inline-flex min-h-[4.25rem] w-full items-center justify-center gap-3 rounded-xl bg-cta px-10 py-4 text-xl font-extrabold text-cta-foreground shadow-lg ring-offset-background transition-colors hover:bg-cta/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto sm:min-w-[24rem] md:min-h-[4.75rem] md:text-2xl"
        >
          Check Your Price
          <ArrowRight
            aria-hidden="true"
            className="h-6 w-6 transition-transform group-hover:translate-x-1 md:h-7 md:w-7"
          />
        </Link>
        <p className="mt-4 text-xs sm:text-sm text-muted-foreground">
          Takes 30 seconds <span aria-hidden="true">•</span> Driveway-safe delivery{" "}
          <span aria-hidden="true">•</span> Cancel anytime
        </p>

        <p className="mt-10 text-sm text-muted-foreground">
          Not sure what size you need?{" "}
          <Link to="/size-helper" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
            <Ruler className="h-4 w-4" /> Use the size helper
          </Link>
        </p>
      </div>
    </section>
  );
};

export default HeroSection;

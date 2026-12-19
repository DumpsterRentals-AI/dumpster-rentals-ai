import { Link } from "react-router-dom";
import { Ruler, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";

/** The first screen of the home page: the headline and one big button that leads to the quote form at /quote. */
const HeroSection = () => {
  return (
    <section className="py-14 md:py-20 bg-hero">
      <div className="container mx-auto px-4 text-center">
        <p className="mb-3 text-xs md:text-sm font-bold uppercase tracking-[0.18em] text-primary">
          A Modern Dumpster Rental Experience
        </p>
        <h1 className="text-3xl md:text-5xl font-extrabold mb-4 max-w-3xl mx-auto leading-tight text-foreground">
          The easiest way to rent a dumpster for your project.
        </h1>
        <p className="text-base md:text-lg max-w-2xl mx-auto mb-8 text-muted-foreground">
          Tell us what you’re cleaning out and get instant, all-inclusive local pricing in seconds—no phone calls, no
          guesswork, and no surprise fees.
        </p>

        <Button
          variant="cta"
          size="lg"
          className="h-16 w-full gap-3 rounded-lg px-12 text-xl font-bold shadow-md sm:w-auto sm:min-w-[22rem] md:text-2xl [&_svg]:size-6"
          asChild
        >
          <Link to="/quote">
            <ShoppingCart aria-hidden="true" />
            Check Your Price
          </Link>
        </Button>

        <p className="mt-8 text-sm text-muted-foreground">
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

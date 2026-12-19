import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import HeroScene from "@/components/HeroScene";
import { useCity } from "@/context/CityContext";
import { featuredReview, heroPhoto } from "@/config/business";
import { formatCurrency } from "@/lib/booking";
import { LARGEST_SIZE, SMALLEST_SIZE } from "@/lib/dumpster-sizes";
import { useServiceArea } from "@/lib/service-area";
import { useStartingPrices } from "@/lib/starting-prices";

/**
 * The first screen of the home page: what we do, one line of live facts, and
 * one button that leads to the quote page. The price and the ZIP count come
 * from Supabase; when either can't be read the sentence is written without it.
 */
const HeroSection = () => {
  const { city } = useCity();
  // "Northern Virginia" already names the state.
  const place = /virginia/i.test(city) ? city : `${city}, VA`;

  const prices = useStartingPrices();
  const zipCount = useServiceArea().data?.zipCount ?? null;
  const priced = Object.values(prices.data ?? {});
  const lowest = priced.length ? Math.min(...priced) : null;

  const range = `${SMALLEST_SIZE.yd} to ${LARGEST_SIZE.yd} yard dumpsters`;
  const reach = zipCount ? `We deliver ${range} to ${zipCount} ZIP codes` : `We deliver ${range}`;
  const facts = lowest ? `${reach}, starting at ${formatCurrency(lowest)}.` : `${reach}.`;

  return (
    <section className="bg-hero">
      <div className="container mx-auto px-4 pb-10 pt-12 md:pt-16 lg:pb-14 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-14">
          <div>
            <h1 className="text-4xl font-bold leading-[1.06] tracking-tight text-foreground sm:text-5xl xl:text-6xl">
              Dumpster rental in <span className="whitespace-nowrap">{place}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              {facts} Enter your delivery address and see the price of each size before you book.
            </p>
            <div className="mt-8 flex flex-col items-start gap-x-6 gap-y-4 sm:flex-row sm:items-center">
              <Button variant="cta" size="lg" className="h-14 w-full px-10 text-lg sm:w-auto" asChild>
                <Link to="/quote">Check your price</Link>
              </Button>
              <Link to="/size-helper" className="text-sm font-semibold text-primary hover:underline">
                Not sure what size? Use the size helper
              </Link>
            </div>
          </div>

          <figure className="mx-auto w-full max-w-2xl">
            {heroPhoto ? (
              <img
                src={heroPhoto.src}
                alt={heroPhoto.alt}
                className="aspect-[4/3] w-full rounded-xl object-cover"
              />
            ) : (
              <>
                <HeroScene />
                <figcaption className="mt-1 text-center text-xs text-muted-foreground">
                  Drawn to scale, so you can see how much driveway it takes.
                </figcaption>
              </>
            )}
          </figure>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container mx-auto px-4 py-5">
          {featuredReview ? (
            <figure className="flex flex-col gap-1 text-sm md:flex-row md:items-baseline md:gap-5">
              <blockquote className="text-foreground">“{featuredReview.text}”</blockquote>
              <figcaption className="shrink-0 text-muted-foreground">
                {featuredReview.name}, {featuredReview.source} review, {featuredReview.date}
              </figcaption>
            </figure>
          ) : (
            <ul className="grid gap-x-10 gap-y-2 text-sm text-foreground md:grid-cols-3">
              <li>Your price in seconds, from your address.</li>
              <li>A to-scale check that it fits your driveway.</li>
              <li>Order online in a few minutes, with no phone call.</li>
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;

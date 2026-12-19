import { useEffect } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PriceCta from "@/components/PriceCta";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LARGEST_SIZE, SIZES, SMALLEST_SIZE, formatDims } from "@/lib/dumpster-sizes";
import { useStartingPrices } from "@/lib/starting-prices";
import { formatCurrency } from "@/lib/booking";

type Point = { term: string; detail: ReactNode };

const INCLUDED: Point[] = [
  { term: "Delivery", detail: "To the address you give us, set where you ask." },
  { term: "Pickup", detail: "We haul the dumpster away at the end of your rental." },
  { term: "A rental period", detail: "The number of days is shown with each size when you book." },
  { term: "A weight allowance", detail: "Shown on the review step, before you place the order." },
];

const CHANGES: Point[] = [
  { term: "Where it's going", detail: "Prices are set by ZIP code." },
  {
    term: "The size",
    detail: `${SIZES.length} sizes, from ${SMALLEST_SIZE.yd} to ${LARGEST_SIZE.yd} cubic yards.`,
  },
  {
    term: "What you're throwing away",
    detail: "Each kind of waste has its own price, which is why the quote form asks.",
  },
];

const EXTRAS: Point[] = [
  {
    term: "Extra weight",
    detail: "The load is weighed after pickup. Weight above your allowance is billed by the ton.",
  },
  {
    term: "Extra days",
    detail:
      "If you need the dumpster longer than the rental period, say so when you book and we'll confirm the extra days with you before delivery.",
  },
  { term: "Sales tax", detail: "Where it applies, tax is listed on the review step before you place the order." },
];

const PointList = ({ id, title, points }: { id: string; title: string; points: Point[] }) => (
  <section aria-labelledby={id}>
    <h2 id={id} className="text-xl font-bold text-foreground">
      {title}
    </h2>
    <dl className="mt-4 border-t border-border">
      {points.map((point) => (
        <div key={point.term} className="border-b border-border py-4">
          <dt className="font-semibold text-foreground">{point.term}</dt>
          <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{point.detail}</dd>
        </div>
      ))}
    </dl>
  </section>
);

/**
 * Roll off dumpster prices. Every dollar figure on this page is read from
 * Supabase through `useStartingPrices`; none is written here.
 */
const DumpsterPrices = () => {
  const prices = useStartingPrices();

  useEffect(() => {
    document.title = "Roll Off Dumpster Prices | DumpsterRentals.AI";
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto max-w-5xl px-4 py-16 md:py-24">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold text-foreground md:text-4xl">Roll off dumpster prices</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Your price depends on where the dumpster is going, its size and what you're throwing away. Below is our
            lowest current price for each size. Enter your address to see yours.
          </p>
          <Button variant="cta" size="lg" className="mt-6 w-full sm:w-auto" asChild>
            <Link to="/quote">Check your price</Link>
          </Button>
        </div>

        {prices.isError && (
          <p role="status" className="mt-10 rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
            Prices didn't load. Reload the page, or enter your address to see the price of each size.
          </p>
        )}

        <div className="mt-10 overflow-hidden rounded-xl border border-border bg-card">
          <table className="w-full text-left">
            <caption className="sr-only">Lowest current price for each dumpster size</caption>
            <thead>
              <tr className="border-b border-border text-sm text-muted-foreground">
                <th scope="col" className="px-4 py-3 font-medium md:px-6">
                  Size
                </th>
                <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell md:px-6">
                  Outside dimensions
                </th>
                <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell md:px-6">
                  Holds about
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium md:px-6">
                  Starting at
                </th>
              </tr>
            </thead>
            <tbody>
              {SIZES.map((size) => {
                const from = prices.data?.[size.yd];
                const loads = `${size.pickupLoads} pickup truck loads`;
                return (
                  <tr key={size.yd} className="border-b border-border last:border-b-0">
                    <th scope="row" className="px-4 py-4 align-top font-normal md:px-6 md:align-middle">
                      <Link
                        to={`/dumpster-sizes/${size.yd}-yard`}
                        className="text-lg font-bold text-foreground hover:text-primary hover:underline"
                      >
                        {size.yd} yard
                      </Link>
                      <span className="mt-0.5 block text-sm text-muted-foreground sm:hidden">{formatDims(size)}</span>
                      <span className="block text-sm text-muted-foreground md:hidden">About {loads}</span>
                    </th>
                    <td className="hidden px-4 py-4 text-muted-foreground sm:table-cell md:px-6">{formatDims(size)}</td>
                    <td className="hidden px-4 py-4 text-muted-foreground md:table-cell md:px-6">{loads}</td>
                    <td className="px-4 py-4 text-right align-top md:px-6 md:align-middle">
                      {from ? (
                        <span className="text-2xl font-bold tabular-nums text-foreground">{formatCurrency(from)}</span>
                      ) : prices.isLoading ? (
                        <Skeleton className="ml-auto h-8 w-24" />
                      ) : prices.isError ? (
                        <span className="text-sm text-muted-foreground">Not loaded</span>
                      ) : (
                        <Link to="/contact" className="whitespace-nowrap text-sm font-semibold text-primary hover:underline">
                          Ask for a quote
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          “Starting at” is our lowest current price for that size anywhere we deliver. Your own price, rental period and
          included weight depend on your ZIP code and are shown before you book.
        </p>

        <div className="mt-16 grid gap-x-12 gap-y-12 md:grid-cols-3">
          <PointList id="price-includes" title="What the price includes" points={INCLUDED} />
          <PointList id="price-changes" title="What changes the price" points={CHANGES} />
          <PointList id="price-extras" title="What can add to the bill" points={EXTRAS} />
        </div>

        <p className="mt-12 text-muted-foreground">
          Not sure which size you need? The{" "}
          <Link to="/size-helper" className="font-semibold text-primary hover:underline">
            size helper
          </Link>{" "}
          works it out from your project.
        </p>

        <PriceCta className="mt-10" />
      </main>
      <Footer />
    </div>
  );
};

export default DumpsterPrices;

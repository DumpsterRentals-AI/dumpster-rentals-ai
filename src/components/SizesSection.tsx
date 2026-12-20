import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import DumpsterDiagram from "@/components/DumpsterDiagram";
import { SIZES, formatDims } from "@/lib/dumpster-sizes";
import { useStartingPrices } from "@/lib/starting-prices";
import { formatCurrency } from "@/lib/booking";

/** What each size is good for. Dimensions and prices are not written here. */
const BEST_FOR: Record<number, string> = {
  10: "Small cleanouts, garage cleanups and minor renovations. Also the size for concrete, dirt and brick.",
  15: "The middle ground: medium cleanouts, small remodels and yard waste when a 10 yard isn't quite enough.",
  20: "Our most popular size. Medium remodels, roofing jobs and basement or attic cleanouts, with a low side for easy loading.",
  30: "Large construction projects, major renovations and whole-home cleanouts.",
  40: "Major commercial projects and very large cleanouts. Best loaded from a dock or with machinery.",
};

type Props = {
  /** "h1" where this section is the whole page, "h2" where it sits inside a longer one. */
  headingLevel?: "h1" | "h2";
};

const SizesSection = ({ headingLevel: Heading = "h2" }: Props) => {
  const prices = useStartingPrices();

  return (
    <section id="sizes" className="py-16 md:py-20 bg-surface">
      <div className="container mx-auto px-4">
        <Heading className="text-2xl font-bold text-center mb-3 text-foreground md:text-4xl">Dumpster Sizes</Heading>
        <p className="text-center text-muted-foreground max-w-2xl mx-auto mb-10">
          Every drawing below is on the same scale, next to a person 5 ft 9 in tall, so you can compare them by eye.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5 max-w-6xl mx-auto">
          {SIZES.map((s) => {
            const from = prices.data?.[s.yd];
            return (
              <Card key={s.yd} className="bg-card border-border shadow-sm text-center flex flex-col">
                <CardHeader className="pb-2 px-4">
                  <DumpsterDiagram yards={s.yd} labels={false} className="mb-2" />
                  <CardTitle className="text-2xl font-bold text-foreground">{s.yd} Yard</CardTitle>
                  <p className="text-sm font-medium text-muted-foreground">{formatDims(s)}</p>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground flex-1 px-4">
                  <p className="text-base font-bold text-primary min-h-6">
                    {from ? `From ${formatCurrency(from)}` : prices.isLoading ? "" : "Ask for a quote"}
                  </p>
                  <p>About {s.pickupLoads} pickup truck loads</p>
                  <p className="text-xs leading-relaxed">{BEST_FOR[s.yd]}</p>
                </CardContent>
                <CardFooter className="justify-center pb-5 px-4">
                  <Button variant="outline" className="w-full border-primary text-primary hover:bg-secondary hover:text-primary" asChild>
                    <Link to={`/dumpster-sizes/${s.yd}-yard`}>Learn more</Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
        <p className="text-center text-xs text-muted-foreground mt-6 max-w-2xl mx-auto">
          “From” is our lowest current price for that size. Your price, rental period and included weight depend on your
          ZIP and are shown before you book.
        </p>
        <div className="text-center mt-8">
          <Button variant="cta" size="lg" asChild>
            <Link to="/size-helper">Help me pick a size</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default SizesSection;

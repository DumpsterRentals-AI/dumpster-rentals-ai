import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import DumpsterDiagram from "@/components/DumpsterDiagram";
import { SIZES, formatDims } from "@/lib/dumpster-sizes";
import { useStartingPrices } from "@/lib/starting-prices";
import { formatCurrency } from "@/lib/booking";

/** What each size is good for, in a few words. Dimensions and prices are not written here. */
const BEST_FOR: Record<number, string> = {
  10: "Small cleanouts, minor renovations, concrete and dirt",
  12: "Yard cleanups, bathroom remodels",
  15: "Medium cleanouts, small remodels, yard waste",
  20: "Most popular: medium remodels, roofing jobs, basement cleanouts",
  30: "Construction sites, major renovations, whole-home cleanouts",
  40: "Major commercial projects, very large cleanouts",
};

/** Where each size usually goes. A guide only: the size helper checks a real driveway. */
const DRIVEWAY_FIT: Record<number, string> = {
  10: "Fits most driveways",
  12: "Fits most driveways",
  15: "Fits most driveways",
  20: "Fits most driveways",
  30: "Best on a construction site",
  40: "Best on a commercial site",
};

const COLUMNS = ["Size", "Pickup Truck Loads", "Typical Weight", "Best For", "Dimensions", "Driveway Fit"];

/**
 * One value in a size's row. On a wide screen it is a table cell under its
 * column heading. On a phone or tablet the headings are hidden and each size
 * becomes its own block, so every value carries its own label.
 */
const Cell = ({ label, nowrap = false, children }: { label: string; nowrap?: boolean; children: ReactNode }) => (
  <td className="flex items-baseline justify-between gap-4 py-1 text-foreground lg:table-cell lg:px-4 lg:py-4 lg:text-center lg:align-middle">
    <span className="shrink-0 font-semibold text-foreground lg:hidden">{label}</span>
    <span className={`text-right lg:text-center ${nowrap ? "whitespace-nowrap" : ""}`}>{children}</span>
  </td>
);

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
        <div className="mx-auto max-w-6xl overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <table className="block w-full text-sm lg:table">
            <thead className="hidden bg-primary text-primary-foreground lg:table-header-group">
              <tr>
                {/* At 125% or 150% screen scaling a hairline of the card shows between header cells. Each cell's ::after covers the join. */}
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="relative px-4 py-4 text-center font-bold leading-tight after:absolute after:inset-y-0 after:-right-px after:w-0.5 after:bg-primary after:content-['']">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="grid gap-px bg-border sm:grid-cols-2 lg:table-row-group lg:bg-transparent">
              {SIZES.map((s) => {
                const from = prices.data?.[s.yd];
                return (
                  <tr
                    key={s.yd}
                    className="block bg-card p-4 sm:last:odd:col-span-2 lg:table-row lg:border-b lg:border-border lg:p-0 lg:last:border-b-0 lg:even:bg-muted/50"
                  >
                    <th scope="row" className="block pb-3 text-left font-normal lg:table-cell lg:px-4 lg:py-4 lg:align-middle">
                      <div className="flex items-center gap-4">
                        <DumpsterDiagram yards={s.yd} labels={false} className="w-28 shrink-0" />
                        <div className="whitespace-nowrap">
                          <Link
                            to={`/dumpster-sizes/${s.yd}-yard`}
                            className="text-lg font-bold text-foreground hover:text-primary hover:underline"
                          >
                            {s.yd} Yard
                          </Link>
                          <p className="min-h-5 text-sm font-bold text-primary">
                            {from ? `From ${formatCurrency(from)}` : prices.isLoading ? "" : "Ask for a quote"}
                          </p>
                        </div>
                      </div>
                    </th>
                    <Cell label={COLUMNS[1]} nowrap>About {s.pickupLoads}</Cell>
                    <Cell label={COLUMNS[2]} nowrap>{s.typicalTons} tons</Cell>
                    <Cell label={COLUMNS[3]}>{BEST_FOR[s.yd]}</Cell>
                    <Cell label={COLUMNS[4]} nowrap>{formatDims(s)}</Cell>
                    <Cell label={COLUMNS[5]}>{DRIVEWAY_FIT[s.yd]}</Cell>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-center text-xs text-muted-foreground mt-6 max-w-2xl mx-auto">
          “From” is our lowest current price for that size. Your price, rental period and included weight depend on your
          ZIP and are shown before you book. Driveway fit is a guide: the size helper checks your own driveway.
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

import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

/** The closing prompt on information pages: one button, to the quote form. */
const PriceCta = ({ className = "" }: { className?: string }) => (
  <div
    className={`flex flex-col items-start justify-between gap-5 rounded-xl border border-border bg-card p-8 md:flex-row md:items-center md:p-10 ${className}`}
  >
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
);

export default PriceCta;

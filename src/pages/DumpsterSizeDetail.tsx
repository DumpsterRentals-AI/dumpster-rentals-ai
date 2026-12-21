import { useParams, Navigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PlacementTool from "@/components/PlacementTool";
import DumpsterDiagram from "@/components/DumpsterDiagram";
import QuoteForm from "@/components/QuoteForm";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle } from "lucide-react";
import { formatDims, getSize } from "@/lib/dumpster-sizes";
import { useStartingPrices } from "@/lib/starting-prices";
import { formatCurrency } from "@/lib/booking";

/** Page copy per size. Dimensions come from dumpster-sizes.ts and prices from Supabase. */
interface SizeData {
  yard: number;
  subheadline: string;
  desc: string;
  whatFits: string[];
  whatNot: string[];
  related: string[];
}

const sizesData: Record<string, SizeData> = {
  "10-yard": {
    yard: 10, subheadline: "Perfect for small cleanouts and tight spaces.",
    desc: "Best for: Small cleanouts, garage cleanups, minor renovations.",
    whatFits: ["Old furniture", "Small renovation debris", "Garage junk", "Yard waste bags"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["15-yard", "20-yard"],
  },
  "12-yard": {
    yard: 12, subheadline: "A step up from the 10 yard for yard cleanups and bathroom remodels.",
    desc: "Best for: Yard cleanups, bathroom remodels, small cleanouts.",
    whatFits: ["Brush and yard waste", "Bathroom fixtures and tile", "Old furniture", "Small renovation debris"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["10-yard", "15-yard"],
  },
  "15-yard": {
    yard: 15, subheadline: "The perfect middle ground for medium cleanouts.",
    desc: "Best for: Medium cleanouts, small remodels, yard waste removal.",
    whatFits: ["Appliances", "Flooring", "Medium renovation debris", "Yard waste"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["10-yard", "20-yard"],
  },
  "20-yard": {
    yard: 20, subheadline: "Our most popular size for home and commercial projects.",
    desc: "Best for: Medium remodels, roofing jobs, basement and attic cleanouts.",
    whatFits: ["Roofing shingles", "Flooring", "Drywall", "Furniture", "General debris"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["15-yard", "30-yard"],
  },
  "30-yard": {
    yard: 30, subheadline: "Built for construction sites and major renovation projects.",
    desc: "Best for: Construction sites, major renovations, demolition jobs.",
    whatFits: ["Framing and siding", "Lumber", "Large amounts of debris", "Demolition waste"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["20-yard", "40-yard"],
  },
  "40-yard": {
    yard: 40, subheadline: "Maximum capacity for major commercial projects.",
    desc: "Best for: Major commercial projects, dock loading, machinery assistance.",
    whatFits: ["Large scale demolition", "Commercial cleanouts", "Bulky construction debris"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["30-yard"],
  },
};

const DumpsterSizeDetail = () => {
  const { size } = useParams<{ size: string }>();
  const data = size ? sizesData[size] : null;
  const prices = useStartingPrices();

  if (!data) return <Navigate to="/dumpster-sizes" replace />;

  const dims = getSize(data.yard);
  const from = prices.data?.[data.yard];
  // A size with no price can't be ordered on the booking page, so its button asks for a quote instead.
  const quoteOnly = !from && !prices.isLoading && !prices.isError;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-12 md:py-16 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">{data.yard}-Yard Dumpster Rental</h1>
          <p className="text-muted-foreground text-lg">{data.subheadline}</p>
        </div>

        {/* Side view, to scale */}
        <div className="max-w-2xl mx-auto mb-8 rounded-xl border border-border bg-card p-4">
          <DumpsterDiagram yards={data.yard} sharedScale={false} />
          <p className="text-center text-xs text-muted-foreground">Side view, drawn to scale next to a person 5 ft 9 in tall.</p>
        </div>

        {/* Specs bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3 max-w-3xl mx-auto">
          <div className="bg-card border border-border rounded-xl py-5 px-2 text-center">
            <p className="text-xl font-bold text-primary min-h-7">
              {from ? formatCurrency(from) : prices.isLoading ? "" : "Ask us"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{from || prices.isLoading ? "Starting At" : "For a Quote"}</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 px-2 text-center">
            <p className="text-xl font-bold text-primary">{formatDims(dims)}</p>
            <p className="text-xs text-muted-foreground mt-1">Length × Width × Height</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 px-2 text-center">
            <p className="text-xl font-bold text-primary">{dims.pickupLoads} loads</p>
            <p className="text-xs text-muted-foreground mt-1">Pickup Trucks It Holds</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 px-2 text-center">
            <p className="text-xl font-bold text-primary">{dims.typicalTons} tons</p>
            <p className="text-xs text-muted-foreground mt-1">Typical Load</p>
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground max-w-2xl mx-auto mb-8">
          “Starting at” is our lowest current price for this size. Your price, rental period and included weight depend
          on your ZIP and are shown before you book.
        </p>

        {/* Book CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-12">
          <Button variant="cta" className="font-bold px-10 py-6 text-base" asChild>
            {quoteOnly ? <Link to="/contact">Ask for a Quote</Link> : <Link to={`/book?size=${data.yard}`}>Book This Size</Link>}
          </Button>
          <Button variant="outline" className="py-6 border-primary text-primary hover:bg-secondary hover:text-primary" asChild>
            <Link to="/size-helper">Not sure? Use the size helper</Link>
          </Button>
        </div>

        <PlacementTool sizeYards={data.yard} className="mb-12 max-w-5xl mx-auto" />

        {/* Description */}
        <p className="text-muted-foreground text-center max-w-2xl mx-auto mb-12 leading-relaxed">{data.desc}</p>

        {/* What Fits / What Not */}
        <div className="grid md:grid-cols-2 gap-6 mb-16 max-w-3xl mx-auto">
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-ok" /> What Fits
            </h2>
            <ul className="space-y-2">
              {data.whatFits.map((item) => (
                <li key={item} className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="text-ok">•</span> {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" /> What NOT to Put In
            </h2>
            <ul className="space-y-2">
              {data.whatNot.map((item) => (
                <li key={item} className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="text-destructive">•</span> {item}
                </li>
              ))}
            </ul>
            <Link to="/faqs" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
              See the full list
            </Link>
          </div>
        </div>

        {/* Quote Form */}
        <div className="mb-16">
          <QuoteForm />
        </div>

        {/* Related Sizes */}
        <div className="mb-12">
          <h2 className="text-xl font-bold text-foreground text-center mb-6">Related Sizes</h2>
          <div className="flex justify-center gap-4">
            {data.related.map((rel) => {
              const relData = sizesData[rel];
              return (
                <Link key={rel} to={`/dumpster-sizes/${rel}`} className="bg-card border border-border rounded-xl p-5 text-center hover:border-primary transition-colors min-w-[140px]">
                  <p className="text-2xl font-bold text-primary">{relData.yard}</p>
                  <p className="text-xs text-muted-foreground">Yard</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDims(getSize(relData.yard))}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default DumpsterSizeDetail;

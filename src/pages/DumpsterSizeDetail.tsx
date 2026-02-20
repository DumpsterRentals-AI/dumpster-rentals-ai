import { useParams, Navigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuoteForm from "@/components/QuoteForm";
import { Button } from "@/components/ui/button";

const sizesData: Record<string, { yard: number; weight: string; days: number; desc: string; dims: { length: number; width: number; height: number }; bestFor: string[] }> = {
  "10-yard": {
    yard: 10, weight: "2 tons", days: 7,
    desc: "Ideal for small cleanouts, garage cleanups, and minor renovation projects. Perfect for tight spaces where a larger dumpster won't fit.",
    dims: { length: 12, width: 8, height: 3.5 },
    bestFor: ["Garage cleanouts", "Small bathroom remodels", "Yard debris removal", "Single-room cleanouts"],
  },
  "15-yard": {
    yard: 15, weight: "2.5 tons", days: 7,
    desc: "The perfect middle ground between our 10 and 20-yard options. Great for medium cleanouts, small remodels, and yard waste removal when a 10-yard just isn't quite enough.",
    dims: { length: 12, width: 8, height: 5.5 },
    bestFor: ["Medium cleanouts", "Small remodels", "Yard waste removal", "Estate cleanouts"],
  },
  "20-yard": {
    yard: 20, weight: "3 tons", days: 10,
    desc: "Our most popular size. Great for medium remodels, roofing jobs, and basement or attic cleanouts. Easy to load with low sidewall height.",
    dims: { length: 22, width: 8, height: 3.5 },
    bestFor: ["Kitchen/bath remodels", "Roofing tear-offs", "Basement cleanouts", "Medium construction"],
  },
  "30-yard": {
    yard: 30, weight: "4 tons", days: 10,
    desc: "Built for large construction projects, major renovations, and demolition jobs. Offers the best combination of capacity, price, and ease of loading.",
    dims: { length: 22, width: 8, height: 5.5 },
    bestFor: ["Large renovations", "New construction", "Demolition projects", "Commercial cleanouts"],
  },
  "40-yard": {
    yard: 40, weight: "5 tons", days: 14,
    desc: "Designed for major commercial projects and very large cleanouts. Best used when loading from a dock or with the assistance of machinery.",
    dims: { length: 22, width: 8, height: 8 },
    bestFor: ["Major commercial projects", "Large-scale demolition", "Industrial cleanouts", "Multi-unit renovations"],
  },
};

const DumpsterSizeDetail = () => {
  const { size } = useParams<{ size: string }>();
  const data = size ? sizesData[size] : null;

  if (!data) return <Navigate to="/dumpster-sizes" replace />;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">{data.yard}-Yard Dumpster</h1>
          <p className="text-muted-foreground text-lg">{data.desc}</p>
        </div>

        <div className="mb-16">
          <QuoteForm />
        </div>

        {/* Specs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12 max-w-3xl mx-auto">
          <div className="bg-card border border-border rounded-xl py-5 text-center">
            <p className="text-2xl font-bold text-primary">{data.dims.length}' × {data.dims.width}'</p>
            <p className="text-xs text-muted-foreground mt-1">Footprint</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 text-center">
            <p className="text-2xl font-bold text-primary">{data.dims.height}'</p>
            <p className="text-xs text-muted-foreground mt-1">Height</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 text-center">
            <p className="text-2xl font-bold text-primary">{data.weight}</p>
            <p className="text-xs text-muted-foreground mt-1">Weight Included</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 text-center">
            <p className="text-2xl font-bold text-primary">{data.days} days</p>
            <p className="text-xs text-muted-foreground mt-1">Rental Period</p>
          </div>
        </div>

        {/* Best For */}
        <div className="max-w-2xl mx-auto mb-12">
          <h2 className="text-xl font-bold text-foreground mb-4 text-center">Best For</h2>
          <div className="grid grid-cols-2 gap-3">
            {data.bestFor.map((item) => (
              <div key={item} className="bg-card border border-border rounded-lg px-4 py-3 text-sm text-muted-foreground">
                <span className="text-primary mr-2">✓</span>{item}
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="rounded-xl bg-card border border-border p-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <h3 className="text-xl font-bold text-foreground">Ready to book your {data.yard}-yard dumpster?</h3>
          <a href="/#sizes">
            <Button className="text-primary-foreground font-bold px-8">Get AI Quote</Button>
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default DumpsterSizeDetail;

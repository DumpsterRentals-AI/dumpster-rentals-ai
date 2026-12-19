import { useParams, Navigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DrivewayFitChecker from "@/components/DrivewayFitChecker";
import QuoteForm from "@/components/QuoteForm";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle } from "lucide-react";

interface SizeData {
  yard: number;
  subheadline: string;
  price: number;
  weight: string;
  days: number;
  desc: string;
  dims: { length: number; width: number; height: number };
  whatFits: string[];
  whatNot: string[];
  related: string[];
}

const sizesData: Record<string, SizeData> = {
  "10-yard": {
    yard: 10, subheadline: "Perfect for small cleanouts and tight spaces.", price: 349, weight: "2 tons", days: 7,
    desc: "Best for: Small cleanouts, garage cleanups, minor renovations.",
    dims: { length: 13, width: 8, height: 3.5 },
    whatFits: ["Old furniture", "Small renovation debris", "Garage junk", "Yard waste bags"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["15-yard", "20-yard"],
  },
  "15-yard": {
    yard: 15, subheadline: "The perfect middle ground for medium cleanouts.", price: 399, weight: "2.5 tons", days: 7,
    desc: "Best for: Medium cleanouts, small remodels, yard waste removal.",
    dims: { length: 16, width: 8, height: 4 },
    whatFits: ["Appliances", "Flooring", "Medium renovation debris", "Yard waste"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["10-yard", "20-yard"],
  },
  "20-yard": {
    yard: 20, subheadline: "Our most popular size for home and commercial projects.", price: 449, weight: "3 tons", days: 10,
    desc: "Best for: Medium remodels, roofing jobs, basement and attic cleanouts.",
    dims: { length: 22, width: 8, height: 3.5 },
    whatFits: ["Roofing shingles", "Flooring", "Drywall", "Furniture", "General debris"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["15-yard", "30-yard"],
  },
  "30-yard": {
    yard: 30, subheadline: "Built for large construction and major renovation projects.", price: 549, weight: "4 tons", days: 10,
    desc: "Best for: Large construction, major renovations, demolition jobs.",
    dims: { length: 22, width: 8, height: 5.5 },
    whatFits: ["Concrete", "Lumber", "Large amounts of debris", "Demolition waste"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["20-yard", "40-yard"],
  },
  "40-yard": {
    yard: 40, subheadline: "Maximum capacity for major commercial projects.", price: 649, weight: "5 tons", days: 14,
    desc: "Best for: Major commercial projects, dock loading, machinery assistance.",
    dims: { length: 22, width: 8, height: 8 },
    whatFits: ["Large scale demolition", "Commercial cleanouts", "Heavy construction debris"],
    whatNot: ["Hazardous materials", "Tires", "Batteries", "Paint"],
    related: ["30-yard"],
  },
};

const DumpsterIllustration = ({ dims }: { dims: { length: number; width: number; height: number } }) => {
  const green = "#3ecf8e";
  const maxH = 8, minH = 3.5;
  const isLong = dims.length >= 20;
  const bodyW = isLong ? 120 : 85;
  const bodyH = 25 + ((dims.height - minH) / (maxH - minH)) * 50;
  const depthX = 24, depthY = 16;
  const svgW = 220, svgH = 160;
  const bx = 20, by = svgH - 35 - bodyH;

  const frontBL = { x: bx, y: by + bodyH };
  const frontBR = { x: bx + bodyW, y: by + bodyH };
  const frontTR = { x: bx + bodyW, y: by };
  const frontTL = { x: bx, y: by };
  const topTL = { x: frontTL.x + depthX, y: frontTL.y - depthY };
  const topTR = { x: frontTR.x + depthX, y: frontTR.y - depthY };
  const sideBR = { x: frontBR.x + depthX, y: frontBR.y - depthY };
  const personX = frontBR.x + depthX + 20;
  const personFeetY = frontBL.y;
  const personH = (5.75 / dims.height) * bodyH;
  const personTopY = personFeetY - personH;
  const ag = 10;

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-sm mx-auto h-40 mb-6" fill="none">
      <polygon points={`${frontBL.x},${frontBL.y} ${frontBR.x},${frontBR.y} ${frontTR.x},${frontTR.y} ${frontTL.x},${frontTL.y}`} stroke={green} strokeWidth="1.5" />
      <polygon points={`${frontTL.x},${frontTL.y} ${topTL.x},${topTL.y} ${topTR.x},${topTR.y} ${frontTR.x},${frontTR.y}`} stroke={green} strokeWidth="1.5" />
      <polygon points={`${frontTR.x},${frontTR.y} ${topTR.x},${topTR.y} ${sideBR.x},${sideBR.y} ${frontBR.x},${frontBR.y}`} stroke={green} strokeWidth="1.5" />
      {[0.33, 0.66].map((f, i) => {
        const ly = frontTL.y + (frontBL.y - frontTL.y) * f;
        return <line key={i} x1={frontTL.x} y1={ly} x2={frontTR.x} y2={ly} stroke={green} strokeWidth="0.7" opacity="0.4" />;
      })}
      <line x1={frontBR.x + ag} y1={frontBR.y} x2={frontBR.x + ag} y2={frontTR.y} stroke={green} strokeWidth="0.8" />
      <text x={frontBR.x + ag + 4} y={(frontBR.y + frontTR.y) / 2 + 1} fill={green} fontSize="8" dominantBaseline="middle">{dims.height}'H</text>
      <line x1={frontBL.x} y1={frontBL.y + ag} x2={frontBR.x} y2={frontBR.y + ag} stroke={green} strokeWidth="0.8" />
      <text x={(frontBL.x + frontBR.x) / 2} y={frontBL.y + ag + 10} fill={green} fontSize="8" textAnchor="middle">{dims.length}'L × {dims.width}'W</text>
      <circle cx={personX} cy={personTopY + 4} r="4" stroke={green} strokeWidth="1" fill="none" />
      <line x1={personX} y1={personTopY + 8} x2={personX} y2={personFeetY - personH * 0.35} stroke={green} strokeWidth="1" />
      <line x1={personX - 6} y1={personTopY + 16} x2={personX + 6} y2={personTopY + 16} stroke={green} strokeWidth="1" />
      <line x1={personX} y1={personFeetY - personH * 0.35} x2={personX - 5} y2={personFeetY} stroke={green} strokeWidth="1" />
      <line x1={personX} y1={personFeetY - personH * 0.35} x2={personX + 5} y2={personFeetY} stroke={green} strokeWidth="1" />
      <text x={personX} y={personFeetY + 10} fill={green} fontSize="7" textAnchor="middle">5'9"</text>
    </svg>
  );
};

const DumpsterSizeDetail = () => {
  const { size } = useParams<{ size: string }>();
  const data = size ? sizesData[size] : null;

  if (!data) return <Navigate to="/dumpster-sizes" replace />;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">{data.yard}-Yard Dumpster Rental</h1>
          <p className="text-muted-foreground text-lg">{data.subheadline}</p>
        </div>

        {/* Illustration */}
        <DumpsterIllustration dims={data.dims} />

        {/* Specs bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10 max-w-3xl mx-auto">
          <div className="bg-card border border-border rounded-xl py-5 text-center">
            <p className="text-xl font-bold text-primary">${data.price}+</p>
            <p className="text-xs text-muted-foreground mt-1">Starting At</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 text-center">
            <p className="text-xl font-bold text-primary">{data.weight}</p>
            <p className="text-xs text-muted-foreground mt-1">Weight Included</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 text-center">
            <p className="text-xl font-bold text-primary">{data.days} days</p>
            <p className="text-xs text-muted-foreground mt-1">Rental Period</p>
          </div>
          <div className="bg-card border border-border rounded-xl py-5 text-center">
            <p className="text-xl font-bold text-primary">{data.dims.length}' × {data.dims.width}' × {data.dims.height}'</p>
            <p className="text-xs text-muted-foreground mt-1">Dimensions</p>
          </div>
        </div>

        {/* Book CTA */}
        <div className="flex justify-center mb-12">
          <Link to={`/book?size=${data.yard}`}>
            <Button className="font-bold px-10 py-6 text-base">Book This Size</Button>
          </Link>
        </div>

        <DrivewayFitChecker sizeYards={data.yard} className="mb-12 max-w-5xl mx-auto" />

        {/* Description */}
        <p className="text-muted-foreground text-center max-w-2xl mx-auto mb-12 leading-relaxed">{data.desc}</p>

        {/* What Fits / What Not */}
        <div className="grid md:grid-cols-2 gap-6 mb-16 max-w-3xl mx-auto">
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-primary" /> What Fits
            </h2>
            <ul className="space-y-2">
              {data.whatFits.map((item) => (
                <li key={item} className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="text-primary">•</span> {item}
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
                  <p className="text-xs text-muted-foreground mt-1">{relData.weight} included</p>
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

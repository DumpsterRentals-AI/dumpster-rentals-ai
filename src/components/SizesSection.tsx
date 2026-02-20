import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const sizes = [
  {
    yard: 10, price: 349, weight: "2 tons", days: 7,
    desc: "Ideal for small cleanouts, garage cleanups, and minor renovation projects. Perfect for tight spaces where a larger dumpster won't fit.",
    dims: { length: 12, width: 8, height: 3.5 },
  },
  {
    yard: 15, price: 399, weight: "2.5 tons", days: 7,
    desc: "The perfect middle ground between our 10 and 20-yard options. Great for medium cleanouts, small remodels, and yard waste removal when a 10-yard just isn't quite enough.",
    dims: { length: 12, width: 8, height: 5.5 },
  },
  {
    yard: 20, price: 449, weight: "3 tons", days: 10,
    desc: "Our most popular size. Great for medium remodels, roofing jobs, and basement or attic cleanouts. Easy to load with low sidewall height.",
    dims: { length: 22, width: 8, height: 3.5 },
  },
  {
    yard: 30, price: 549, weight: "4 tons", days: 10,
    desc: "Built for large construction projects, major renovations, and demolition jobs. Offers the best combination of capacity, price, and ease of loading.",
    dims: { length: 22, width: 8, height: 5.5 },
  },
  {
    yard: 40, price: 649, weight: "5 tons", days: 14,
    desc: "Designed for major commercial projects and very large cleanouts. Best used when loading from a dock or with the assistance of machinery.",
    dims: { length: 22, width: 8, height: 8 },
  },
];

const DumpsterIllustration = ({ dims }: { dims: { length: number; width: number; height: number } }) => {
  const svgW = 180;
  const svgH = 140;
  const green = "#3ecf8e";

  // Scale dumpster visually — height is the variable that matters most
  const maxH = 8;
  const minH = 3.5;
  const isLong = dims.length >= 20;

  // Dumpster body dimensions in SVG units
  const bodyW = isLong ? 100 : 70;
  const bodyH = 20 + ((dims.height - minH) / (maxH - minH)) * 40; // 20-60px range
  const depthX = 20;
  const depthY = 14;

  // Position dumpster
  const bx = 20;
  const by = svgH - 30 - bodyH;

  // 3/4 perspective: front face + top face + right side
  const frontBL = { x: bx, y: by + bodyH };
  const frontBR = { x: bx + bodyW, y: by + bodyH };
  const frontTR = { x: bx + bodyW, y: by };
  const frontTL = { x: bx, y: by };

  const topTL = { x: frontTL.x + depthX, y: frontTL.y - depthY };
  const topTR = { x: frontTR.x + depthX, y: frontTR.y - depthY };
  const sideBR = { x: frontBR.x + depthX, y: frontBR.y - depthY };

  // Human silhouette — 5'9" reference, scaled relative to dumpster height
  const personFeetY = frontBL.y;
  const personH = (5.75 / dims.height) * bodyH;
  const personX = frontBR.x + depthX + 16;
  const personTopY = personFeetY - personH;

  // Arrow helper positions
  const arrowGap = 8;

  return (
    <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-24 mb-2" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Front face */}
      <polygon
        points={`${frontBL.x},${frontBL.y} ${frontBR.x},${frontBR.y} ${frontTR.x},${frontTR.y} ${frontTL.x},${frontTL.y}`}
        stroke={green} strokeWidth="1.5" fill="none"
      />
      {/* Top face */}
      <polygon
        points={`${frontTL.x},${frontTL.y} ${topTL.x},${topTL.y} ${topTR.x},${topTR.y} ${frontTR.x},${frontTR.y}`}
        stroke={green} strokeWidth="1.5" fill="none"
      />
      {/* Right side face */}
      <polygon
        points={`${frontTR.x},${frontTR.y} ${topTR.x},${topTR.y} ${sideBR.x},${sideBR.y} ${frontBR.x},${frontBR.y}`}
        stroke={green} strokeWidth="1.5" fill="none"
      />
      {/* Horizontal lines on front (detail) */}
      {[0.33, 0.66].map((f, i) => {
        const ly = frontTL.y + (frontBL.y - frontTL.y) * f;
        return <line key={i} x1={frontTL.x} y1={ly} x2={frontTR.x} y2={ly} stroke={green} strokeWidth="0.7" opacity="0.5" />;
      })}

      {/* Height arrow (right side) */}
      <line x1={frontBR.x + arrowGap} y1={frontBR.y} x2={frontBR.x + arrowGap} y2={frontTR.y} stroke={green} strokeWidth="0.8" markerStart="url(#arrowDown)" markerEnd="url(#arrowUp)" />
      <text x={frontBR.x + arrowGap + 3} y={(frontBR.y + frontTR.y) / 2 + 1} fill={green} fontSize="7" dominantBaseline="middle">{dims.height}'</text>

      {/* Width arrow (bottom) */}
      <line x1={frontBL.x} y1={frontBL.y + arrowGap} x2={frontBR.x} y2={frontBR.y + arrowGap} stroke={green} strokeWidth="0.8" markerStart="url(#arrowLeft)" markerEnd="url(#arrowRight)" />
      <text x={(frontBL.x + frontBR.x) / 2} y={frontBL.y + arrowGap + 8} fill={green} fontSize="7" textAnchor="middle">{dims.length}'</text>

      {/* Human silhouette */}
      {/* Head */}
      <circle cx={personX} cy={personTopY + 4} r="3.5" stroke={green} strokeWidth="1" fill="none" />
      {/* Body */}
      <line x1={personX} y1={personTopY + 7.5} x2={personX} y2={personFeetY - personH * 0.35} stroke={green} strokeWidth="1" />
      {/* Arms */}
      <line x1={personX - 5} y1={personTopY + 14} x2={personX + 5} y2={personTopY + 14} stroke={green} strokeWidth="1" />
      {/* Left leg */}
      <line x1={personX} y1={personFeetY - personH * 0.35} x2={personX - 4} y2={personFeetY} stroke={green} strokeWidth="1" />
      {/* Right leg */}
      <line x1={personX} y1={personFeetY - personH * 0.35} x2={personX + 4} y2={personFeetY} stroke={green} strokeWidth="1" />

      {/* Arrow markers */}
      <defs>
        <marker id="arrowUp" markerWidth="4" markerHeight="4" refX="2" refY="4" orient="auto"><path d="M0,4 L2,0 L4,4" fill={green} /></marker>
        <marker id="arrowDown" markerWidth="4" markerHeight="4" refX="2" refY="0" orient="auto"><path d="M0,0 L2,4 L4,0" fill={green} /></marker>
        <marker id="arrowLeft" markerWidth="4" markerHeight="4" refX="4" refY="2" orient="auto"><path d="M4,0 L0,2 L4,4" fill={green} /></marker>
        <marker id="arrowRight" markerWidth="4" markerHeight="4" refX="0" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4" fill={green} /></marker>
      </defs>
    </svg>
  );
};

const SizesSection = () => {
  return (
    <section id="sizes" className="bg-background py-16 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">
          Dumpster Sizes
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 max-w-6xl mx-auto">
          {sizes.map((s) => (
            <Card key={s.yard} className="bg-card border-border shadow-sm text-center flex flex-col">
              <CardHeader className="pb-2">
                <DumpsterIllustration dims={s.dims} />
                <CardTitle className="text-3xl font-bold text-primary">{s.yard} Yard</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-muted-foreground flex-1">
                <p className="text-2xl font-bold text-foreground">
                  ${s.price}<span className="text-sm font-normal text-muted-foreground">+</span>
                </p>
                <p>Up to {s.weight} included</p>
                <p>{s.days}-day rental period</p>
                <p className="text-xs leading-relaxed mt-2">{s.desc}</p>
              </CardContent>
              <CardFooter className="justify-center pb-6">
                <Button className="w-full text-primary-foreground">SELECT</Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SizesSection;

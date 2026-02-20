import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const sizes = [
  { yard: 10, price: 349, weight: "2 tons", days: 7, desc: "Small cleanouts & garage projects" },
  { yard: 20, price: 449, weight: "3 tons", days: 10, desc: "Medium remodels & roofing jobs" },
  { yard: 30, price: 549, weight: "4 tons", days: 10, desc: "Large construction & demolition" },
  { yard: 40, price: 649, weight: "5 tons", days: 14, desc: "Major commercial projects" },
];

const SizesSection = () => {
  return (
    <section id="sizes" className="bg-background py-16 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">
          Dumpster Sizes
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
          {sizes.map((s) => (
            <Card key={s.yard} className="bg-card border-0 shadow-sm text-center">
              <CardHeader className="pb-2">
                <CardTitle className="text-3xl font-bold text-primary">{s.yard} Yard</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-muted-foreground">
                <p className="text-2xl font-bold text-foreground">
                  ${s.price}<span className="text-sm font-normal text-muted-foreground">+</span>
                </p>
                <p>Up to {s.weight} included</p>
                <p>{s.days}-day rental period</p>
                <p className="text-xs">{s.desc}</p>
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

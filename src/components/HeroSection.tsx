import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Sparkles } from "lucide-react";

const wasteTypes = [
  "General Waste",
  "Yard Waste",
  "Construction",
  "Concrete/Brick",
  "Dirt",
  "Asphalt",
];

const HeroSection = () => {
  const [selected, setSelected] = useState<string[]>([]);
  const [zip, setZip] = useState("");

  const toggle = (type: string) => {
    setSelected((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  return (
    <section className="bg-hero py-16 md:py-24">
      <div className="container mx-auto px-4 text-center">
        <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4 max-w-3xl mx-auto leading-tight">
          The Smarter Way to Rent a Dumpster
        </h1>
        <p className="text-foreground text-base md:text-lg max-w-2xl mx-auto mb-10">
          Our AI-powered instant quote engine delivers complete transparency — so you always know
          exactly what you're paying. No hidden fees. Ever.
        </p>

        {/* Quote form */}
        <div className="bg-card rounded-xl p-6 md:p-8 max-w-2xl mx-auto shadow-lg">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            What type of waste do you have?
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
            {wasteTypes.map((type) => (
              <label
                key={type}
                className="flex items-center gap-2 cursor-pointer text-sm text-foreground"
              >
                <Checkbox
                  checked={selected.includes(type)}
                  onCheckedChange={() => toggle(type)}
                />
                {type}
              </label>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              placeholder="Enter Zip Code"
              value={zip}
              onChange={(e) => setZip(e.target.value)}
              className="flex-1 bg-background"
            />
            <Button size="lg" className="gap-2 bg-[hsl(142,76%,36%)] text-white hover:bg-[hsl(142,76%,30%)]">
              <Sparkles className="h-4 w-4" />
              Get AI Quote
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;

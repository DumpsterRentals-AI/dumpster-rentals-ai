import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { HelpCircle } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const wasteTypes = [
  { name: "General Waste", tip: "Household junk, furniture, appliances" },
  { name: "Yard Waste", tip: "Branches, leaves, grass clippings" },
  { name: "Concrete/Brick", tip: "Heavy masonry materials" },
  { name: "Construction", tip: "Lumber, drywall, roofing materials" },
  { name: "Dirt", tip: "Clean fill dirt and soil" },
  { name: "Asphalt", tip: "Road and driveway asphalt" },
];

const QuoteForm = () => {
  const [selected, setSelected] = useState<string[]>([]);
  const [zip, setZip] = useState("");

  const toggle = (type: string) => {
    setSelected((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  return (
    <div className="relative bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left">
      <h3 className="text-lg font-bold text-foreground underline underline-offset-4 mb-6">
        Instant Quote &amp; Online Ordering
      </h3>

      <div className="mb-5">
        <span className="text-xs font-bold tracking-wide text-foreground uppercase">
          Waste Type:
        </span>
        <TooltipProvider delayDuration={200}>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-3 mt-3">
            {wasteTypes.map(({ name, tip }) => (
              <label
                key={name}
                className="flex items-center gap-2 cursor-pointer text-sm text-foreground"
              >
                <Checkbox
                  checked={selected.includes(name)}
                  onCheckedChange={() => toggle(name)}
                />
                {name}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs max-w-[180px]">
                    {tip}
                  </TooltipContent>
                </Tooltip>
              </label>
            ))}
          </div>
        </TooltipProvider>
      </div>

      <div className="flex items-center gap-3 mb-2">
        <span className="text-xs font-bold tracking-wide text-foreground uppercase whitespace-nowrap">
          Zip Code:
        </span>
        <Input
          placeholder="00000"
          value={zip}
          onChange={(e) => setZip(e.target.value)}
          className="max-w-[140px] rounded-full bg-background text-center"
        />
      </div>

      <button
        className="absolute -bottom-4 right-6 bg-primary hover:bg-primary/90 font-bold text-sm uppercase tracking-wider px-8 py-3 rounded-md shadow-md transition-colors"
        style={{ color: "#111111" }}
      >
        Get a Quote
      </button>
    </div>
  );
};

export default QuoteForm;

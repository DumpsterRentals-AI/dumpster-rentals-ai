import { useState } from "react";
import { Link } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { HelpCircle, Loader2, CheckCircle, XCircle } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AIProjectAdvisor from "@/components/AIProjectAdvisor";

const wasteTypes = [
  { name: "General Waste", tip: "Household junk, furniture, appliances" },
  { name: "Yard Waste", tip: "Branches, leaves, grass clippings" },
  { name: "Concrete/Brick", tip: "Heavy masonry materials" },
  { name: "Construction", tip: "Lumber, drywall, roofing materials" },
  { name: "Dirt", tip: "Clean fill dirt and soil" },
  { name: "Asphalt", tip: "Road and driveway asphalt" },
];

type QuoteResult = {
  serviceable: boolean;
  sizes?: Array<{ size_yards: number; min_price: number }>;
} | null;

const QuoteForm = () => {
  const [selected, setSelected] = useState<string[]>([]);
  const [zip, setZip] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QuoteResult>(null);

  const toggle = (type: string) => {
    setSelected((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleSubmit = async () => {
    if (selected.length === 0) {
      toast.error("Please select at least one waste type.");
      return;
    }
    if (!/^\d{5}$/.test(zip)) {
      toast.error("Please enter a valid 5-digit zip code.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      // Insert quote request
      await supabase.from("quote_requests").insert({
        zip_code: zip,
        debris_type: selected.join(", "),
      });

      // Check serviceability
      const { data: serviceData } = await supabase
        .from("service_zip_codes")
        .select("zip")
        .eq("zip", zip)
        .limit(1);

      if (!serviceData || serviceData.length === 0) {
        setResult({ serviceable: false });
      } else {
        // Get pricing
        const { data: pricingData } = await supabase
          .from("pricing_public")
          .select("size_yards, sell_price")
          .eq("zip_code", zip)
          .order("size_yards", { ascending: true });

        // Group by size_yards and get min price
        const sizeMap = new Map<number, number>();
        pricingData?.forEach((row) => {
          if (row.size_yards != null && row.sell_price != null) {
            const current = sizeMap.get(row.size_yards);
            if (current === undefined || row.sell_price < current) {
              sizeMap.set(row.size_yards, row.sell_price);
            }
          }
        });

        const sizes = Array.from(sizeMap.entries()).map(([size_yards, min_price]) => ({
          size_yards,
          min_price,
        }));

        setResult({ serviceable: true, sizes });
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="relative bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left">
        <h3 className="text-lg font-bold text-foreground underline underline-offset-4 mb-6">
          Instant Quote &amp; AI Project Plan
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
            maxLength={5}
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="absolute -bottom-4 right-6 bg-primary hover:bg-primary/90 font-bold text-sm uppercase tracking-wider px-8 py-3 rounded-md shadow-md transition-colors disabled:opacity-50"
          style={{ color: "#111111" }}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            "Get a Quote"
          )}
        </button>
      </div>

      {/* Results */}
      {result && !result.serviceable && (
        <div className="bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-center">
          <XCircle className="h-10 w-10 text-destructive mx-auto mb-3" />
          <h4 className="text-lg font-bold text-foreground mb-2">
            Sorry, we don't service your area yet
          </h4>
          <p className="text-muted-foreground text-sm">
            Give us a call at{" "}
            <a href="tel:8885551234" className="text-primary hover:underline font-medium">
              (888) 555-1234
            </a>{" "}
            or email{" "}
            <a href="mailto:support@dumpsterrentals.ai" className="text-primary hover:underline font-medium">
              support@dumpsterrentals.ai
            </a>{" "}
            and we'll do our best to help.
          </p>
        </div>
      )}

      {result && result.serviceable && (
        <div className="bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle className="h-6 w-6 text-primary shrink-0" />
            <h4 className="text-lg font-bold text-foreground">
              Available Dumpster Sizes in {zip}
            </h4>
          </div>
          {result.sizes && result.sizes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {result.sizes.map(({ size_yards, min_price }) => (
                <div
                  key={size_yards}
                  className="bg-background border border-border rounded-lg p-4 flex flex-col items-center gap-2"
                >
                  <span className="text-2xl font-bold text-foreground">
                    {size_yards} Yard
                  </span>
                  <span className="text-primary font-semibold">
                    Starting at ${Math.round(min_price)}
                  </span>
                  <Link
                    to={`/book?zip=${zip}&size=${size_yards}&debris=${encodeURIComponent(
                      selected.join(",")
                    )}`}
                    className="mt-2 inline-flex items-center justify-center rounded-md bg-primary px-4 py-1.5 text-sm font-bold transition-colors hover:bg-primary/90"
                    style={{ color: "#111111" }}
                  >
                    Book Now
                  </Link>
                  <Link
                    to={`/dumpster-sizes/${size_yards}-yard`}
                    className="text-xs text-primary hover:underline"
                  >
                    View Details →
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              No pricing available for this zip code yet. Please call us at{" "}
              <a href="tel:8885551234" className="text-primary hover:underline font-medium">
                (888) 555-1234
              </a>.
            </p>
          )}
        </div>
      )}

      <AIProjectAdvisor
        zipCode={zip}
        wasteTypes={selected}
        quoteOptions={result?.serviceable ? result.sizes : undefined}
      />
    </div>
  );
};

export default QuoteForm;

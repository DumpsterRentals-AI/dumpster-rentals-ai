import { useState } from "react";
import { Link } from "react-router-dom";
import WasteTypePicker from "@/components/WasteTypePicker";
import { Input } from "@/components/ui/input";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { business } from "@/config/business";
import { mapWasteTypesToDb } from "@/lib/debris-types";
import { getZipPricing } from "@/lib/quote-pricing";
import { toast } from "sonner";

type QuoteResult = {
  serviceable: boolean;
  sizes?: Array<{ size_yards: number; min_price: number }>;
  estimated?: boolean;
  pricingZip?: string;
  referenceCity?: string;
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
        const dbDebrisTypes = mapWasteTypesToDb(selected);
        const pricing = await getZipPricing(zip, dbDebrisTypes);

        if (!pricing) {
          setResult({ serviceable: true, sizes: [] });
        } else {
          setResult({
            serviceable: true,
            sizes: pricing.sizes,
            estimated: pricing.estimated,
            pricingZip: pricing.pricingZip,
            referenceCity: pricing.referenceCity,
          });
        }
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left">
        <h3 className="text-lg font-bold text-foreground mb-6">Get an instant price</h3>

        <div className="mb-5">
          <span className="text-xs font-bold tracking-wide text-foreground uppercase">
            Waste Type:
          </span>
          <WasteTypePicker selected={selected} onToggle={toggle} className="mt-3" />
        </div>

        <div className="flex items-center gap-3 mb-6">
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
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="flex min-h-[3.25rem] w-full items-center justify-center rounded-xl bg-cta px-8 py-3 text-base font-bold text-cta-foreground shadow-md transition-colors hover:bg-cta/90 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Get My Instant Quote"}
        </button>
        <p className="mt-3 text-center text-xs sm:text-sm text-muted-foreground">
          Takes 30 seconds <span aria-hidden="true">•</span> Driveway-safe delivery{" "}
          <span aria-hidden="true">•</span> Cancel anytime
        </p>
      </div>

      {/* Results */}
      {result && !result.serviceable && (
        <div className="bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-center">
          <XCircle className="h-10 w-10 text-destructive mx-auto mb-3" />
          <h4 className="text-lg font-bold text-foreground mb-2">
            Sorry, we don't service your area yet
          </h4>
          <p className="text-muted-foreground text-sm">
            Email us at{" "}
            <a href={`mailto:${business.mailto}`} className="text-primary hover:underline font-medium">
              {business.email}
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
          {result.estimated && result.pricingZip && (
            <p className="text-sm text-muted-foreground mb-4">
              Prices estimated from nearby zip {result.pricingZip}
              {result.referenceCity ? ` (${result.referenceCity})` : ""}. Final price may vary
              slightly for your location.
            </p>
          )}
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
                    className="mt-2 inline-flex items-center justify-center rounded-md bg-cta px-4 py-1.5 text-sm font-bold text-cta-foreground transition-colors hover:bg-cta/90"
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
              No pricing available for this zip code yet. Email us at{" "}
              <a href={`mailto:${business.mailto}`} className="text-primary hover:underline font-medium">
                {business.email}
              </a>{" "}
              for a custom quote.
            </p>
          )}
          {result.sizes && result.sizes.length > 0 && (
            <p className="mt-4 text-sm text-muted-foreground text-center">
              Not sure which size?{" "}
              <Link to="/size-helper" className="font-semibold text-primary hover:underline">
                The size helper works it out from your project
              </Link>
              .
            </p>
          )}
        </div>
      )}

    </div>
  );
};

export default QuoteForm;

import { useState } from "react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle, XCircle, MapPin, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { business } from "@/config/business";
import { mapWasteTypesToDb } from "@/lib/debris-types";
import { getZipPricing } from "@/lib/quote-pricing";
import { WASTE_TYPES } from "@/lib/waste-types";
import { toast } from "sonner";
import ChoiceCard from "@/components/ChoiceCard";
import AIProjectAdvisor from "@/components/AIProjectAdvisor";

type QuoteResult = {
  serviceable: boolean;
  sizes?: Array<{ size_yards: number; min_price: number }>;
  estimated?: boolean;
  pricingZip?: string;
  referenceCity?: string;
} | null;

const QuoteForm = () => {
  const [zip, setZip] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QuoteResult>(null);

  const toggle = (type: string) => {
    setSelected((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleSubmit = async () => {
    if (!/^\d{5}$/.test(zip)) {
      toast.error("Please enter your 5-digit ZIP code.");
      return;
    }
    if (selected.length === 0) {
      toast.error("Tap at least one type of stuff you're throwing away.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      await supabase.from("quote_requests").insert({
        zip_code: zip,
        debris_type: selected.join(", "),
      });

      const { data: serviceData } = await supabase
        .from("service_zip_codes")
        .select("zip")
        .eq("zip", zip)
        .limit(1);

      if (!serviceData?.length) {
        setResult({ serviceable: false });
        return;
      }

      const pricing = await getZipPricing(zip, mapWasteTypesToDb(selected));
      if (!pricing) {
        setResult({ serviceable: true, sizes: [] });
        return;
      }

      setResult({
        serviceable: true,
        sizes: pricing.sizes,
        estimated: pricing.estimated,
        pricingZip: pricing.pricingZip,
        referenceCity: pricing.referenceCity,
      });
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="get-quote" className="space-y-6 scroll-mt-24">
      <div className="bg-card rounded-3xl border-2 border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left space-y-6">
        <div className="text-center space-y-2">
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Step 1 & 2</p>
          <h3 className="text-2xl md:text-3xl font-bold text-foreground">Get Your Price</h3>
          <p className="text-muted-foreground">Enter your ZIP, tap what you're tossing, hit the button.</p>
        </div>

        <div className="space-y-2">
          <label htmlFor="quote-zip" className="flex items-center gap-2 text-base font-bold text-foreground">
            <MapPin className="h-5 w-5 text-primary" />
            Your ZIP code
          </label>
          <Input
            id="quote-zip"
            inputMode="numeric"
            placeholder="e.g. 20175"
            value={zip}
            onChange={(e) => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))}
            className="h-14 text-2xl font-bold text-center rounded-2xl bg-background border-2"
            maxLength={5}
          />
        </div>

        <div className="space-y-3">
          <p className="text-base font-bold text-foreground">What are you throwing away?</p>
          <p className="text-sm text-muted-foreground">Tap one or more — big buttons, easy pick.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {WASTE_TYPES.map(({ name, emoji, tip }) => (
              <ChoiceCard
                key={name}
                emoji={emoji}
                title={name}
                subtitle={tip}
                selected={selected.includes(name)}
                onClick={() => toggle(name)}
              />
            ))}
          </div>
        </div>

        <Button
          onClick={handleSubmit}
          disabled={loading}
          size="lg"
          className="w-full h-14 text-lg font-bold rounded-2xl"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Finding prices…
            </>
          ) : (
            <>
              Show My Prices
              <ArrowRight className="h-5 w-5 ml-2" />
            </>
          )}
        </Button>
      </div>

      {result && !result.serviceable && (
        <div className="bg-card rounded-3xl border-2 border-border p-8 max-w-2xl mx-auto shadow-lg text-center">
          <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h4 className="text-xl font-bold text-foreground mb-2">We don't deliver to {zip} yet</h4>
          <p className="text-muted-foreground">
            Email{" "}
            <a href={`mailto:${business.mailto}`} className="text-primary font-semibold hover:underline">
              {business.email}
            </a>{" "}
            and we'll try to help.
          </p>
        </div>
      )}

      {result?.serviceable && (
        <div className="bg-card rounded-3xl border-2 border-primary/30 p-6 md:p-8 max-w-2xl mx-auto shadow-lg">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="h-8 w-8 text-primary shrink-0" />
            <div>
              <p className="text-sm font-bold uppercase text-primary">Step 3 — Pick a size</p>
              <h4 className="text-xl font-bold text-foreground">Prices for {zip}</h4>
            </div>
          </div>

          {result.estimated && result.pricingZip && (
            <p className="text-sm text-muted-foreground mb-5 bg-accent/50 rounded-xl p-3">
              Estimated from nearby ZIP {result.pricingZip}
              {result.referenceCity ? ` (${result.referenceCity})` : ""}. Your final price may be slightly different.
            </p>
          )}

          {result.sizes && result.sizes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {result.sizes.map(({ size_yards, min_price }) => (
                <div
                  key={size_yards}
                  className="rounded-2xl border-2 border-border bg-background p-5 flex flex-col items-center gap-3"
                >
                  <span className="text-4xl font-bold text-foreground">{size_yards}</span>
                  <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Yard Dumpster
                  </span>
                  <span className="text-2xl font-bold text-primary">${Math.round(min_price)}</span>
                  <Link
                    to={`/book?zip=${zip}&size=${size_yards}&debris=${encodeURIComponent(selected.join(","))}`}
                    className="w-full"
                  >
                    <Button size="lg" className="w-full h-12 text-base font-bold rounded-xl">
                      Book This One
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-4">
              No online price yet for {zip}. Email{" "}
              <a href={`mailto:${business.mailto}`} className="text-primary font-semibold hover:underline">
                {business.email}
              </a>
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

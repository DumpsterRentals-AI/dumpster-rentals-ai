import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle, XCircle, MapPin, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { business } from "@/config/business";
import { mapWasteTypesToDb } from "@/lib/debris-types";
import { getZipPricing } from "@/lib/quote-pricing";
import {
  loadBookingSession,
  saveBookingSession,
  MOST_POPULAR_SIZE_YARDS,
} from "@/lib/booking-session";
import { WASTE_TYPES } from "@/lib/waste-types";
import { toast } from "sonner";
import ChoiceCard from "@/components/ChoiceCard";
import TrustBar from "@/components/TrustBar";
import SocialProofSnippet from "@/components/SocialProofSnippet";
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
  const [selected, setSelected] = useState<string[]>(["General Waste"]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QuoteResult>(null);
  const lastFetchKey = useRef("");
  const hasResultForKey = useRef("");

  useEffect(() => {
    const saved = loadBookingSession();
    if (saved.zip) setZip(saved.zip);
    if (saved.debris?.length) setSelected(saved.debris);
  }, []);

  const fetchQuote = useCallback(async (silent = false) => {
    if (!/^\d{5}$/.test(zip)) {
      if (!silent) toast.error("Please enter your 5-digit ZIP code.");
      return;
    }
    if (selected.length === 0) {
      if (!silent) toast.error("Tap at least one type of stuff you're throwing away.");
      return;
    }

    const fetchKey = `${zip}:${selected.join(",")}`;
    if (fetchKey === lastFetchKey.current && hasResultForKey.current === fetchKey) return;
    lastFetchKey.current = fetchKey;

    setLoading(true);
    setResult(null);
    saveBookingSession({ zip, debris: selected });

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
        hasResultForKey.current = fetchKey;
        return;
      }

      const pricing = await getZipPricing(zip, mapWasteTypesToDb(selected));
      if (!pricing) {
        setResult({ serviceable: true, sizes: [] });
        hasResultForKey.current = fetchKey;
        return;
      }

      setResult({
        serviceable: true,
        sizes: pricing.sizes,
        estimated: pricing.estimated,
        pricingZip: pricing.pricingZip,
        referenceCity: pricing.referenceCity,
      });
      hasResultForKey.current = fetchKey;
    } catch {
      if (!silent) toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [zip, selected]);

  // Auto-fetch when ZIP complete — fewer clicks = higher completion (Hick's law / funnel studies).
  useEffect(() => {
    if (zip.length !== 5 || selected.length === 0) return;
    const timer = setTimeout(() => void fetchQuote(true), 600);
    return () => clearTimeout(timer);
  }, [zip, selected, fetchQuote]);

  const toggle = (type: string) => {
    setSelected((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const sortedSizes = [...(result?.sizes ?? [])].sort((a, b) => {
    if (a.size_yards === MOST_POPULAR_SIZE_YARDS) return -1;
    if (b.size_yards === MOST_POPULAR_SIZE_YARDS) return 1;
    return a.size_yards - b.size_yards;
  });

  return (
    <div id="get-quote" className="space-y-6 scroll-mt-24">
      <div className="bg-card rounded-3xl border-2 border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left space-y-6">
        <div className="text-center space-y-4">
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Step 1 & 2</p>
          <h3 className="text-2xl md:text-3xl font-bold text-foreground">Get Your Price</h3>
          <TrustBar compact />
          <SocialProofSnippet />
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
          {zip.length === 5 && loading && (
            <p className="text-sm text-center text-primary font-medium animate-pulse">
              Checking prices in your area…
            </p>
          )}
        </div>

        <div className="space-y-3">
          <p className="text-base font-bold text-foreground">What are you throwing away?</p>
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
          onClick={() => void fetchQuote()}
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
              <h4 className="text-xl font-bold text-foreground">Your prices for {zip}</h4>
            </div>
          </div>

          <p className="text-sm text-muted-foreground mb-4">
            All-in price includes delivery & pickup. <strong>No payment due now</strong> — we confirm before
            you're charged.
          </p>

          {result.estimated && result.pricingZip && (
            <p className="text-sm text-muted-foreground mb-5 bg-accent/50 rounded-xl p-3">
              Estimated from nearby ZIP {result.pricingZip}
              {result.referenceCity ? ` (${result.referenceCity})` : ""}.
            </p>
          )}

          {sortedSizes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {sortedSizes.map(({ size_yards, min_price }) => (
                <div
                  key={size_yards}
                  className={`relative rounded-2xl border-2 bg-background p-5 flex flex-col items-center gap-3 ${
                    size_yards === MOST_POPULAR_SIZE_YARDS
                      ? "border-primary shadow-md"
                      : "border-border"
                  }`}
                >
                  {size_yards === MOST_POPULAR_SIZE_YARDS && (
                    <span className="absolute -top-3 rounded-full bg-primary px-3 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                      Most Popular
                    </span>
                  )}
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
                      Book This One →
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

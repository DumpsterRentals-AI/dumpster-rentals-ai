import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { HelpCircle, Loader2, CheckCircle, XCircle } from "lucide-react";
import AddressField from "@/components/AddressField";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { business } from "@/config/business";
import { mapWasteTypesToDb } from "@/lib/debris-types";
import { getZipPricing } from "@/lib/quote-pricing";
import { findAddress, hasMapsKey, mapsRefused, onMapsRefused, type FoundAddress } from "@/lib/google-maps";
import { zipFromText } from "@/lib/address-lookup";
import { clearQuoteHandoff, saveQuoteHandoff } from "@/lib/quote-handoff";
import { toast } from "sonner";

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
  estimated?: boolean;
  pricingZip?: string;
  referenceCity?: string;
} | null;

type Props = {
  /** Heading inside the card. Pass null on a page whose own heading already says it. */
  heading?: string | null;
};

/** Where the prices on screen are for. */
type Quoted = { zip: string; street: string };

const QuoteForm = ({ heading = "Get an instant price" }: Props) => {
  const fieldId = useId();
  const [selected, setSelected] = useState<string[]>([]);
  // What is typed in the box: a street address, or just a ZIP code.
  const [place, setPlace] = useState("");
  // The address picked from Google's list, while the box still shows it.
  const [picked, setPicked] = useState<FoundAddress | null>(null);
  const [quoted, setQuoted] = useState<Quoted | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QuoteResult>(null);

  // Address lookup needs the site's Google key. Without it the box asks for a ZIP, as before.
  const [lookup, setLookup] = useState(() => hasMapsKey && !mapsRefused());
  useEffect(() => onMapsRefused(() => setLookup(false)), []);

  const toggle = (type: string) => {
    setSelected((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  /** The ZIP prices are keyed on, worked out from whatever the customer gave us. */
  const resolvePlace = async (): Promise<Quoted | null> => {
    if (picked?.zip) return { zip: picked.zip, street: picked.exact ? picked.street : "" };
    const typedZip = zipFromText(place);
    if (typedZip) return { zip: typedZip, street: "" };
    if (!lookup) return null;
    // Typed a full address without picking from the list, or picked a street with no ZIP of its own.
    try {
      const found = await findAddress(picked?.label || place);
      return found?.zip ? { zip: found.zip, street: found.exact ? found.street : "" } : null;
    } catch {
      return null;
    }
  };

  const handleSubmit = async () => {
    if (selected.length === 0) {
      toast.error("Please select at least one waste type.");
      return;
    }
    if (!place.trim()) {
      toast.error(lookup ? "Enter your delivery address or ZIP code." : "Please enter a valid 5-digit zip code.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const where = await resolvePlace();
      if (!where) {
        toast.error(
          lookup
            ? "We couldn't find a ZIP code for that address. Pick it from the list, or type your ZIP code."
            : "Please enter a valid 5-digit zip code.",
        );
        return;
      }
      const { zip } = where;
      setQuoted(where);
      // The booking page picks the street up from here, so it isn't typed twice.
      if (where.street) saveQuoteHandoff({ zip, address: where.street });
      else clearQuoteHandoff();

      // Insert quote request. Only the ZIP is saved, never the street address.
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

  const where = quoted ? (quoted.street ? `${quoted.street}, ${quoted.zip}` : quoted.zip) : "";
  const bookLink = (sizeYards: number) =>
    `/book?zip=${quoted?.zip ?? ""}&size=${sizeYards}&debris=${encodeURIComponent(selected.join(","))}${
      quoted?.street ? "&from=quote" : ""
    }`;

  return (
    <div className="space-y-6">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
        className="bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left"
      >
        {heading && <h3 className="text-lg font-bold text-foreground mb-6">{heading}</h3>}

        <fieldset className="mb-6">
          <legend className="text-sm font-semibold text-foreground">What are you throwing away?</legend>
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
        </fieldset>

        <label htmlFor={fieldId} className="block text-sm font-semibold text-foreground">
          {lookup ? "Delivery address" : "ZIP code"}
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
          {lookup ? (
            <AddressField
              id={fieldId}
              className="flex-1"
              value={place}
              onType={(text) => {
                setPlace(text);
                setPicked(null);
              }}
              onPick={(address) => {
                setPicked(address);
                if (address.label) setPlace(address.label);
              }}
              placeholder="Street address or ZIP code"
              aria-describedby={`${fieldId}-hint`}
            />
          ) : (
            <Input
              id={fieldId}
              placeholder="00000"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className="bg-background sm:max-w-[160px]"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
            />
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 min-w-[9.5rem] items-center justify-center rounded-md bg-cta px-6 text-sm font-bold text-cta-foreground shadow-sm transition-colors hover:bg-cta/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Checking prices" /> : "Check price"}
          </button>
        </div>
        {lookup && (
          <p id={`${fieldId}-hint`} className="mt-2 text-xs text-muted-foreground">
            Start typing and pick your address from the list. A ZIP code on its own works too.
          </p>
        )}
      </form>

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
        <div className="bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left">
          <div className="flex items-start gap-2 mb-4">
            <CheckCircle className="h-6 w-6 text-primary shrink-0" />
            <h4 className="text-lg font-bold text-foreground">
              Dumpster sizes we can deliver to {where}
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
                    to={bookLink(size_yards)}
                    className="mt-2 inline-flex items-center justify-center rounded-md bg-cta px-4 py-1.5 text-sm font-bold text-cta-foreground transition-colors hover:bg-cta/90"
                  >
                    Book Now
                  </Link>
                  <Link
                    to={`/dumpster-sizes/${size_yards}-yard`}
                    className="text-xs text-primary hover:underline"
                  >
                    View details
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

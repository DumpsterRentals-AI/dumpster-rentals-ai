import { useState } from "react";
import { Link } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { HelpCircle, Loader2, CheckCircle, XCircle, ArrowRight, ShieldCheck } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AIProjectAdvisor from "@/components/AIProjectAdvisor";
import { buildCheckoutRequestMessage, isCheckoutRequestReady } from "@/lib/checkoutRequest";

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

const fallbackSizes = [10, 15, 20, 30, 40].map((size_yards) => ({ size_yards, min_price: undefined }));

const QuoteForm = () => {
  const [selected, setSelected] = useState<string[]>([]);
  const [zip, setZip] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QuoteResult>(null);
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<number | undefined>();
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [placementNotes, setPlacementNotes] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutSubmitted, setCheckoutSubmitted] = useState(false);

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
    setSelectedSize(null);
    setSelectedPrice(undefined);
    setCheckoutSubmitted(false);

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

  const availableSizes = result?.serviceable ? (result.sizes?.length ? result.sizes : fallbackSizes) : [];
  const quoteReady = Boolean(result?.serviceable);

  const handleSelectSize = (size_yards: number, min_price?: number) => {
    setSelectedSize(size_yards);
    setSelectedPrice(min_price);
    setCheckoutSubmitted(false);
  };

  const handleCheckoutSubmit = async () => {
    const request = {
      customerName,
      customerEmail,
      customerPhone,
      address,
      deliveryDate,
      placementNotes,
      zipCode: zip,
      wasteTypes: selected,
      sizeYards: selectedSize ?? undefined,
      quotedPrice: selectedPrice,
      projectType: "checkout-request",
    };

    if (!selectedSize) {
      toast.error("Choose a dumpster size before checkout.");
      return;
    }

    if (!isCheckoutRequestReady(request)) {
      toast.error("Please complete the required checkout fields.");
      return;
    }

    setCheckoutLoading(true);

    try {
      const message = buildCheckoutRequestMessage(request);

      const { error: quoteError } = await supabase.from("quote_requests").insert({
        zip_code: zip,
        debris_type: selected.join(", "),
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim(),
        customer_phone: customerPhone.trim(),
        size_yards: selectedSize,
        quoted_price: selectedPrice ?? null,
        project_type: "checkout-request",
        converted: false,
      });

      if (quoteError) {
        throw quoteError;
      }

      const { error: contactError } = await supabase.from("contact_submissions").insert({
        first_name: customerName.trim(),
        email: customerEmail.trim(),
        phone: customerPhone.trim(),
        subject: "checkout-request",
        message,
      });

      if (contactError) {
        throw contactError;
      }

      setCheckoutSubmitted(true);
      toast.success("Checkout request sent. We will confirm availability shortly.");
    } catch {
      toast.error("We could not send your checkout request. Please call us instead.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div id="quote" className="space-y-6">
      <div className="max-w-2xl mx-auto grid grid-cols-3 gap-2 text-left">
        {[
          { label: "Quote", active: true },
          { label: "AI Plan", active: quoteReady },
          { label: "Checkout", active: Boolean(selectedSize) },
        ].map((step, index) => (
          <div key={step.label} className={`rounded-lg border p-3 ${step.active ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
            <p className="text-xs font-bold text-primary">Step {index + 1}</p>
            <p className="text-sm font-semibold text-foreground">{step.label}</p>
          </div>
        ))}
      </div>

      <div className="relative bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left">
        <h3 className="text-lg font-bold text-foreground underline underline-offset-4 mb-6">
          Start with 2 quick details
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          Select what you are tossing and enter the delivery zip. We will show available sizes and unlock checkout.
        </p>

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
            "See Sizes"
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
                  className={`bg-background border rounded-lg p-4 flex flex-col items-center gap-2 ${
                    selectedSize === size_yards ? "border-primary ring-2 ring-primary/30" : "border-border"
                  }`}
                >
                  <span className="text-2xl font-bold text-foreground">
                    {size_yards} Yard
                  </span>
                  <span className="text-primary font-semibold">
                    Starting at ${Math.round(min_price)}
                  </span>
                  <Button
                    size="sm"
                    className="w-full text-primary-foreground"
                    onClick={() => handleSelectSize(size_yards, min_price)}
                  >
                    {selectedSize === size_yards ? "Selected" : "Choose Size"}
                  </Button>
                  <Link
                    to={`/dumpster-sizes/${size_yards}-yard`}
                    className="text-sm text-primary hover:underline mt-1"
                  >
                    View Details →
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-muted-foreground text-sm">
                No live pricing is available for this zip yet. Choose a likely size to continue and we will confirm price before payment.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {fallbackSizes.map(({ size_yards }) => (
                  <Button
                    key={size_yards}
                    variant={selectedSize === size_yards ? "default" : "outline"}
                    className={selectedSize === size_yards ? "text-primary-foreground" : ""}
                    onClick={() => handleSelectSize(size_yards)}
                  >
                    {size_yards} Yard
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <AIProjectAdvisor
        zipCode={zip}
        wasteTypes={selected}
        quoteOptions={result?.serviceable ? result.sizes : undefined}
        selectedSize={selectedSize}
        onSelectSize={handleSelectSize}
      />

      <div id="checkout" className="bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left">
        <div className="flex items-start gap-3 mb-5">
          <div className="h-10 w-10 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-wide text-primary uppercase">Simple Checkout</p>
            <h3 className="text-xl font-bold text-foreground">Reserve your spot</h3>
            <p className="text-sm text-muted-foreground mt-1">
              No payment is collected here. Send the request and support confirms availability, final price, and payment link.
            </p>
          </div>
        </div>

        {selectedSize ? (
          <div className="rounded-lg bg-background border border-primary/30 p-4 mb-5">
            <p className="text-sm text-muted-foreground">Selected dumpster</p>
            <p className="text-2xl font-bold text-foreground">
              {selectedSize}-yard {typeof selectedPrice === "number" ? `• starts at $${Math.round(selectedPrice)}` : "• price confirmation needed"}
            </p>
          </div>
        ) : (
          <div className="rounded-lg bg-background border border-border p-4 mb-5">
            <p className="text-sm text-muted-foreground">Choose a dumpster size above to unlock checkout.</p>
          </div>
        )}

        {checkoutSubmitted ? (
          <div className="rounded-lg bg-primary/10 border border-primary/30 p-5 text-center">
            <CheckCircle className="h-10 w-10 text-primary mx-auto mb-3" />
            <h4 className="font-bold text-foreground mb-1">Request received</h4>
            <p className="text-sm text-muted-foreground">
              We will confirm availability, final price, and payment details shortly.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input placeholder="Full name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} />
              <Input placeholder="Phone" type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} />
            </div>
            <Input placeholder="Email" type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} />
            <Input placeholder="Delivery address" value={address} onChange={(event) => setAddress(event.target.value)} />
            <div>
              <label className="text-xs font-bold uppercase text-foreground block mb-2">
                Preferred delivery date
              </label>
              <Input
                placeholder="Example: June 27, 2026"
                value={deliveryDate}
                onChange={(event) => setDeliveryDate(event.target.value)}
              />
            </div>
            <Textarea
              placeholder="Placement notes: driveway, street, gate code, timing needs..."
              value={placementNotes}
              onChange={(event) => setPlacementNotes(event.target.value)}
            />
            <Button
              onClick={handleCheckoutSubmit}
              disabled={!selectedSize || checkoutLoading}
              className="w-full text-primary-foreground font-bold"
            >
              {checkoutLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Send Checkout Request
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuoteForm;

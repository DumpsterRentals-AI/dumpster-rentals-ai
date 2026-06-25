import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle,
  Loader2,
  XCircle,
  Truck,
  ArrowLeft,
  ArrowRight,
  Home,
  Store,
  HardHat,
  Building2,
  ChevronDown,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StepProgress from "@/components/StepProgress";
import ChoiceCard from "@/components/ChoiceCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { toast } from "sonner";
import { business } from "@/config/business";
import TrustBar from "@/components/TrustBar";
import SocialProofSnippet from "@/components/SocialProofSnippet";
import {
  loadBookingSession,
  saveBookingSession,
  clearBookingSession,
  MOST_POPULAR_SIZE_YARDS,
  tomorrowIsoDate,
} from "@/lib/booking-session";
import { WASTE_TYPES, WASTE_TYPE_NAMES } from "@/lib/waste-types";
import {
  PROJECT_TYPES,
  TIME_PREFERENCES,
  type ProjectType,
  type SizeOption,
  computePricing,
  fetchSizeOptionsWithFallback,
  formatCurrency,
  isServiceable,
  submitBooking,
} from "@/lib/booking";

const projectTypeValues = PROJECT_TYPES.map((p) => p.value) as [ProjectType, ...ProjectType[]];

const PROJECT_ICONS: Record<ProjectType, typeof Home> = {
  residential: Home,
  commercial: Store,
  construction: HardHat,
  roofing: Building2,
};

const today = new Date();
today.setHours(0, 0, 0, 0);
const minDate = today.toISOString().split("T")[0];

const bookingSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your name."),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[\d\s()+-]{7,}$/, "Please enter a valid phone number."),
  customerEmail: z
    .string()
    .trim()
    .email("Please enter a valid email.")
    .optional()
    .or(z.literal("")),
  companyName: z.string().trim().optional(),
  address: z.string().trim().min(5, "Please enter your street address."),
  projectType: z.enum(projectTypeValues),
  deliveryDate: z
    .string()
    .min(1, "Please pick a delivery day.")
    .refine((d) => new Date(d) >= today, "Pick today or a future date."),
  timePreference: z.string().optional(),
  placementNotes: z.string().optional(),
  streetPermitNeeded: z.boolean(),
});

type BookingFormValues = z.infer<typeof bookingSchema>;
type Step = "pick" | "deliver" | "confirm" | "done";

const BOOKING_STEPS = ["Your Dumpster", "Delivery Info", "Confirm"];

const Book = () => {
  const [params] = useSearchParams();
  const savedSession = loadBookingSession();
  const initialZip = (params.get("zip") ?? savedSession.zip ?? "").replace(/\D/g, "").slice(0, 5);
  const initialSize = Number(params.get("size")?.replace(/\D/g, "")) || null;
  const initialDebris = (params.get("debris") ?? "")
    .split(",")
    .map((d) => d.trim())
    .filter((d) => WASTE_TYPE_NAMES.includes(d as (typeof WASTE_TYPE_NAMES)[number]));
  const initialProject = (params.get("project") ?? "residential") as ProjectType;

  const [zip, setZip] = useState(initialZip);
  const [zipInput, setZipInput] = useState(initialZip);
  const [sizeOptions, setSizeOptions] = useState<SizeOption[]>([]);
  const [selectedSize, setSelectedSize] = useState<SizeOption | null>(null);
  const [debris, setDebris] = useState<string[]>(
    initialDebris.length ? initialDebris : ["General Waste"]
  );
  const [pricingMeta, setPricingMeta] = useState<{
    estimated: boolean;
    pricingZip: string;
    referenceCity?: string;
  }>({ estimated: false, pricingZip: initialZip });
  const [pricingState, setPricingState] = useState<
    "idle" | "loading" | "ok" | "unserviceable" | "no-pricing" | "error"
  >("idle");
  const [step, setStep] = useState<Step>("pick");
  const [skippedPick, setSkippedPick] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showExtras, setShowExtras] = useState(false);
  const [orderResult, setOrderResult] = useState<{ orderNumber: string; total: number } | null>(
    null
  );

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      customerName: savedSession.customerName ?? "",
      customerPhone: savedSession.customerPhone ?? "",
      customerEmail: savedSession.customerEmail ?? "",
      companyName: "",
      address: savedSession.address ?? "",
      projectType: projectTypeValues.includes(initialProject) ? initialProject : "residential",
      deliveryDate: tomorrowIsoDate(),
      timePreference: "any",
      placementNotes: "",
      streetPermitNeeded: false,
    },
  });

  useEffect(() => {
    const sub = form.watch((values) => {
      saveBookingSession({
        zip,
        debris,
        customerName: values.customerName,
        customerPhone: values.customerPhone,
        customerEmail: values.customerEmail,
        address: values.address,
        projectType: values.projectType,
      });
    });
    return () => sub.unsubscribe();
  }, [form, zip, debris]);

  const loadPricing = async (zipToLoad: string) => {
    if (!/^\d{5}$/.test(zipToLoad)) {
      toast.error("Enter a 5-digit ZIP code.");
      return;
    }
    setPricingState("loading");
    setZip(zipToLoad);
    setSelectedSize(null);
    setSizeOptions([]);
    try {
      const serviceable = await isServiceable(zipToLoad);
      if (!serviceable) {
        setPricingState("unserviceable");
        return;
      }
      const result = await fetchSizeOptionsWithFallback(zipToLoad);
      if (result.options.length === 0) {
        setPricingState("no-pricing");
        return;
      }
      setSizeOptions(result.options);
      setPricingMeta({
        estimated: result.estimated,
        pricingZip: result.pricingZip,
        referenceCity: result.referenceCity,
      });
      const preselect = initialSize
        ? result.options.find((o) => o.size_yards === initialSize)
        : result.options.find((o) => o.size_yards === MOST_POPULAR_SIZE_YARDS);
      setSelectedSize(preselect ?? result.options[0]);
      setPricingState("ok");
      saveBookingSession({ zip: zipToLoad, debris });
    } catch {
      setPricingState("error");
      toast.error("Couldn't load prices. Please try again.");
    }
  };

  useEffect(() => {
    if (/^\d{5}$/.test(initialZip)) {
      void loadPricing(initialZip);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Endowed progress: skip pick step when user already chose size on homepage (reduces steps = higher conversion).
  useEffect(() => {
    if (
      pricingState === "ok" &&
      initialZip &&
      initialSize &&
      selectedSize &&
      step === "pick" &&
      !skippedPick
    ) {
      setSkippedPick(true);
      setStep("deliver");
    }
  }, [pricingState, initialZip, initialSize, selectedSize, step, skippedPick]);

  const pricing = useMemo(
    () => (selectedSize ? computePricing(selectedSize.base_price, selectedSize.tax_rate) : null),
    [selectedSize]
  );

  const toggleDebris = (type: string) =>
    setDebris((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));

  const goToStep = (next: Step) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const continueFromPick = () => {
    if (!selectedSize) {
      toast.error("Tap a dumpster size to continue.");
      return;
    }
    if (debris.length === 0) {
      toast.error("Tap at least one type of stuff you're throwing away.");
      return;
    }
    goToStep("deliver");
  };

  const continueFromDeliver = form.handleSubmit(() => goToStep("confirm"));

  const placeOrder = async () => {
    if (!selectedSize) return;
    const v = form.getValues();
    setSubmitting(true);
    try {
      const result = await submitBooking({
        zip,
        size: selectedSize,
        debrisTypes: debris,
        projectType: v.projectType,
        customerName: v.customerName,
        customerPhone: v.customerPhone,
        customerEmail: v.customerEmail || undefined,
        companyName: v.companyName || undefined,
        address: v.address,
        deliveryDate: v.deliveryDate,
        timePreference: v.timePreference,
        placementNotes: v.placementNotes || undefined,
        streetPermitNeeded: v.streetPermitNeeded,
      });
      setOrderResult(result);
      clearBookingSession();
      goToStep("done");
    } catch {
      toast.error("Couldn't place your order. Please try again or email us.");
    } finally {
      setSubmitting(false);
    }
  };

  const values = form.getValues();
  const stepIndex = step === "pick" ? 1 : step === "deliver" ? 2 : step === "confirm" ? 3 : 3;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-10 md:py-14 max-w-2xl pb-28 md:pb-14">
        {step !== "done" && (
          <div className="text-center mb-8 space-y-4">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">Book Your Dumpster</h1>
            {skippedPick && step === "deliver" ? (
              <p className="text-primary font-semibold text-lg bg-primary/10 rounded-2xl py-3 px-4">
                ✓ Size & price saved — you're already halfway done!
              </p>
            ) : (
              <p className="text-muted-foreground text-lg">Big buttons. Few steps. You're almost done.</p>
            )}
            <TrustBar compact />
            <StepProgress steps={BOOKING_STEPS} current={stepIndex} />
          </div>
        )}

        {step === "done" && orderResult ? (
          <div className="bg-card border-2 border-primary/30 rounded-3xl p-8 md:p-10 text-center shadow-lg">
            <CheckCircle className="h-16 w-16 text-primary mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-foreground mb-2">You're All Set! 🎉</h1>
            <p className="text-lg text-muted-foreground mb-6">
              Thanks, {values.customerName.split(" ")[0]}! We'll confirm your delivery soon.
            </p>
            <div className="inline-flex flex-col items-center gap-1 bg-background border-2 border-border rounded-2xl px-8 py-5 mb-6">
              <span className="text-sm uppercase tracking-wide text-muted-foreground">Order #</span>
              <span className="text-3xl font-bold text-primary">{orderResult.orderNumber}</span>
            </div>
            <div className="max-w-sm mx-auto text-left text-base space-y-2 mb-8 bg-accent/30 rounded-2xl p-5">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">{selectedSize?.size_yards}-yard dumpster</span>
                <span className="font-bold">{formatCurrency(orderResult.total)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Deliver to</span>
                <span className="font-semibold text-right">{values.address}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Delivery day</span>
                <span className="font-semibold">{values.deliveryDate}</span>
              </div>
            </div>
            <Link to="/">
              <Button size="lg" className="h-12 px-8 font-bold rounded-xl">
                Back to Home
              </Button>
            </Link>
          </div>
        ) : null}

        {step === "pick" && (
          <div className="space-y-6">
            <section className="bg-card border-2 border-border rounded-3xl p-6 space-y-5">
              <h2 className="text-xl font-bold text-foreground">Where should we deliver?</h2>
              <div className="flex gap-3">
                <Input
                  inputMode="numeric"
                  maxLength={5}
                  placeholder="ZIP code"
                  value={zipInput}
                  onChange={(e) => setZipInput(e.target.value.replace(/\D/g, "").slice(0, 5))}
                  className="h-14 text-2xl font-bold text-center rounded-2xl border-2 flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => loadPricing(zipInput)}
                  disabled={pricingState === "loading"}
                  className="h-14 px-5 rounded-2xl font-bold border-2 shrink-0"
                >
                  {pricingState === "loading" ? <Loader2 className="h-5 w-5 animate-spin" /> : "Go"}
                </Button>
              </div>

              {pricingState === "unserviceable" && (
                <div className="flex items-start gap-3 text-sm bg-destructive/5 border border-destructive/20 rounded-2xl p-4">
                  <XCircle className="h-5 w-5 text-destructive shrink-0" />
                  <p>
                    We don't deliver to {zip} yet. Email{" "}
                    <a href={`mailto:${business.mailto}`} className="text-primary font-semibold">
                      {business.email}
                    </a>
                  </p>
                </div>
              )}
              {pricingState === "no-pricing" && (
                <p className="text-sm text-muted-foreground">
                  No price online for {zip} yet — email{" "}
                  <a href={`mailto:${business.mailto}`} className="text-primary font-semibold">
                    {business.email}
                  </a>
                </p>
              )}

              {pricingState === "ok" && (
                <>
                  {pricingMeta.estimated && (
                    <p className="text-sm text-muted-foreground bg-accent/50 rounded-xl p-3">
                      Prices estimated from nearby ZIP {pricingMeta.pricingZip}
                      {pricingMeta.referenceCity ? ` (${pricingMeta.referenceCity})` : ""}.
                    </p>
                  )}
                  <p className="font-bold text-foreground">Tap your dumpster size:</p>
                  <div className="grid grid-cols-2 gap-3">
                    {sizeOptions.map((opt) => (
                      <ChoiceCard
                        key={opt.size_yards}
                        selected={selectedSize?.size_yards === opt.size_yards}
                        onClick={() => setSelectedSize(opt)}
                        title={`${opt.size_yards} Yard`}
                        subtitle={formatCurrency(opt.base_price)}
                        badge={
                          opt.size_yards === MOST_POPULAR_SIZE_YARDS ? "Most Popular" : undefined
                        }
                      />
                    ))}
                  </div>
                </>
              )}
            </section>

            {pricingState === "ok" && (
              <section className="bg-card border-2 border-border rounded-3xl p-6 space-y-4">
                <h2 className="text-xl font-bold text-foreground">What are you throwing away?</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {WASTE_TYPES.map(({ name, emoji, tip }) => (
                    <ChoiceCard
                      key={name}
                      emoji={emoji}
                      title={name}
                      subtitle={tip}
                      selected={debris.includes(name)}
                      onClick={() => toggleDebris(name)}
                    />
                  ))}
                </div>
              </section>
            )}

            <Button
              onClick={continueFromPick}
              disabled={pricingState !== "ok" || !selectedSize}
              size="lg"
              className="w-full h-14 text-lg font-bold rounded-2xl"
            >
              Next: Delivery Info
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </div>
        )}

        {step === "deliver" && (
          <form onSubmit={continueFromDeliver} className="space-y-6">
            <section className="bg-card border-2 border-border rounded-3xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-foreground">What kind of project?</h2>
              <div className="grid grid-cols-2 gap-3">
                {PROJECT_TYPES.map((p) => {
                  const Icon = PROJECT_ICONS[p.value];
                  const active = form.watch("projectType") === p.value;
                  return (
                    <ChoiceCard
                      key={p.value}
                      selected={active}
                      onClick={() => form.setValue("projectType", p.value)}
                      title={p.label}
                    >
                      <Icon className="h-6 w-6 text-primary mt-2" />
                    </ChoiceCard>
                  );
                })}
              </div>
            </section>

            <section className="bg-card border-2 border-border rounded-3xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-foreground">When should we deliver?</h2>
              <div>
                <Label htmlFor="deliveryDate" className="text-base font-semibold">
                  Delivery day
                </Label>
                <Input
                  id="deliveryDate"
                  type="date"
                  min={minDate}
                  className="mt-2 h-14 text-lg rounded-2xl border-2 bg-background"
                  {...form.register("deliveryDate")}
                />
                {form.formState.errors.deliveryDate && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.deliveryDate.message}
                  </p>
                )}
              </div>
              <div>
                <p className="text-base font-semibold mb-2">Time of day</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {TIME_PREFERENCES.map((t) => (
                    <ChoiceCard
                      key={t.value}
                      selected={form.watch("timePreference") === t.value}
                      onClick={() => form.setValue("timePreference", t.value)}
                      title={t.label}
                      className="!p-3"
                    />
                  ))}
                </div>
              </div>
            </section>

            <section className="bg-card border-2 border-border rounded-3xl p-6 space-y-4">
              <h2 className="text-xl font-bold text-foreground">Where & who?</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="address" className="text-base font-semibold">
                    Street address
                  </Label>
                  <Input
                    id="address"
                    placeholder="123 Main St"
                    className="mt-2 h-12 text-base rounded-xl border-2 bg-background"
                    {...form.register("address")}
                  />
                  {form.formState.errors.address && (
                    <p className="text-sm text-destructive mt-1">{form.formState.errors.address.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="customerName" className="text-base font-semibold">
                    Your name
                  </Label>
                  <Input
                    id="customerName"
                    className="mt-2 h-12 text-base rounded-xl border-2 bg-background"
                    {...form.register("customerName")}
                  />
                  {form.formState.errors.customerName && (
                    <p className="text-sm text-destructive mt-1">
                      {form.formState.errors.customerName.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="customerPhone" className="text-base font-semibold">
                    Phone number
                  </Label>
                  <Input
                    id="customerPhone"
                    type="tel"
                    placeholder="(555) 123-4567"
                    className="mt-2 h-12 text-base rounded-xl border-2 bg-background"
                    {...form.register("customerPhone")}
                  />
                  {form.formState.errors.customerPhone && (
                    <p className="text-sm text-destructive mt-1">
                      {form.formState.errors.customerPhone.message}
                    </p>
                  )}
                </div>
              </div>

              <Collapsible open={showExtras} onOpenChange={setShowExtras}>
                <CollapsibleTrigger asChild>
                  <Button type="button" variant="ghost" className="w-full justify-between rounded-xl">
                    <span className="text-muted-foreground">More options (email, company, notes)</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${showExtras ? "rotate-180" : ""}`}
                    />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4 pt-4">
                  <div>
                    <Label htmlFor="customerEmail">Email (optional)</Label>
                    <Input
                      id="customerEmail"
                      type="email"
                      className="mt-2 h-12 rounded-xl border-2 bg-background"
                      {...form.register("customerEmail")}
                    />
                  </div>
                  <div>
                    <Label htmlFor="companyName">Company (optional)</Label>
                    <Input
                      id="companyName"
                      className="mt-2 h-12 rounded-xl border-2 bg-background"
                      {...form.register("companyName")}
                    />
                  </div>
                  <div>
                    <Label htmlFor="placementNotes">Where to put the dumpster? (optional)</Label>
                    <Textarea
                      id="placementNotes"
                      rows={2}
                      placeholder="e.g. left side of driveway"
                      className="mt-2 rounded-xl border-2 bg-background"
                      {...form.register("placementNotes")}
                    />
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer text-sm">
                    <Checkbox
                      checked={form.watch("streetPermitNeeded")}
                      onCheckedChange={(c) => form.setValue("streetPermitNeeded", c === true)}
                    />
                    Dumpster goes on a public street (may need a permit)
                  </label>
                </CollapsibleContent>
              </Collapsible>
            </section>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => goToStep("pick")}
                className="h-14 rounded-2xl border-2 font-bold flex-1"
              >
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Button>
              <Button type="submit" className="h-14 rounded-2xl font-bold text-lg flex-[2]">
                Review Order
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </div>
          </form>
        )}

        {step === "confirm" && selectedSize && pricing && (
          <div className="space-y-6">
            <SocialProofSnippet />
            <section className="bg-card border-2 border-primary/30 rounded-3xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <Truck className="h-8 w-8 text-primary" />
                <h2 className="text-2xl font-bold">{selectedSize.size_yards}-Yard Dumpster</h2>
              </div>
              <dl className="text-base divide-y divide-border">
                <div className="flex justify-between py-3">
                  <dt className="text-muted-foreground">Price</dt>
                  <dd className="font-semibold">{formatCurrency(pricing.basePrice)}</dd>
                </div>
                {pricing.taxAmount > 0 && (
                  <div className="flex justify-between py-3">
                    <dt className="text-muted-foreground">Tax</dt>
                    <dd className="font-semibold">{formatCurrency(pricing.taxAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between py-4 text-xl font-bold">
                  <dt>Total</dt>
                  <dd className="text-primary">{formatCurrency(pricing.total)}</dd>
                </div>
              </dl>
            </section>

            <section className="bg-card border-2 border-border rounded-3xl p-6 text-base space-y-3">
              <h2 className="text-xl font-bold mb-2">Your order</h2>
              <Row label="Name" value={values.customerName} />
              <Row label="Phone" value={values.customerPhone} />
              <Row label="Address" value={`${values.address}, ${zip}`} />
              <Row label="Delivery" value={values.deliveryDate} />
              <Row
                label="Time"
                value={TIME_PREFERENCES.find((t) => t.value === values.timePreference)?.label ?? "Any time"}
              />
              <Row label="Project" value={PROJECT_TYPES.find((p) => p.value === values.projectType)?.label ?? ""} />
              <Row label="Stuff" value={debris.join(", ")} />
            </section>

            <p className="text-center text-sm text-muted-foreground bg-accent/40 rounded-xl py-3 px-4">
              No payment collected now. We'll confirm your order and total before charging.
            </p>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => goToStep("deliver")}
                disabled={submitting}
                className="h-14 rounded-2xl border-2 font-bold flex-1"
              >
                <ArrowLeft className="h-4 w-4 mr-1" /> Edit
              </Button>
              <Button
                type="button"
                onClick={placeOrder}
                disabled={submitting}
                className="h-14 rounded-2xl font-bold text-lg flex-[2]"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin mr-2" /> Placing order…
                  </>
                ) : (
                  `Place Order · ${formatCurrency(pricing.total)}`
                )}
              </Button>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4 py-1">
    <span className="text-muted-foreground shrink-0">{label}</span>
    <span className="font-medium text-right">{value}</span>
  </div>
);

export default Book;

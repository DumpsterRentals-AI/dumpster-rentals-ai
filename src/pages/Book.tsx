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
  Phone,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DrivewayFitChecker from "@/components/DrivewayFitChecker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  PROJECT_TYPES,
  TIME_PREFERENCES,
  type ProjectType,
  type SizeOption,
  computePricing,
  fetchSizeOptions,
  formatCurrency,
  isServiceable,
  submitBooking,
} from "@/lib/booking";

const wasteTypes = [
  "General Waste",
  "Yard Waste",
  "Concrete/Brick",
  "Construction",
  "Dirt",
  "Asphalt",
];

const projectTypeValues = PROJECT_TYPES.map((p) => p.value) as [ProjectType, ...ProjectType[]];

const today = new Date();
today.setHours(0, 0, 0, 0);
const minDate = today.toISOString().split("T")[0];

const bookingSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your full name."),
  customerPhone: z
    .string()
    .trim()
    .regex(/^[\d\s()+-]{7,}$/, "Please enter a valid phone number."),
  customerEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .optional()
    .or(z.literal("")),
  companyName: z.string().trim().optional(),
  address: z.string().trim().min(5, "Please enter the full delivery address."),
  projectType: z.enum(projectTypeValues),
  deliveryDate: z
    .string()
    .min(1, "Please choose a delivery date.")
    .refine((d) => new Date(d) >= today, "Delivery date must be today or later."),
  timePreference: z.string().optional(),
  placementNotes: z.string().optional(),
  streetPermitNeeded: z.boolean(),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

type Step = "details" | "review" | "done";

const Book = () => {
  const [params] = useSearchParams();
  const initialZip = (params.get("zip") ?? "").replace(/\D/g, "").slice(0, 5);
  const initialSize = Number(params.get("size")?.replace(/\D/g, "")) || null;
  const initialDebris = (params.get("debris") ?? "")
    .split(",")
    .map((d) => d.trim())
    .filter((d) => wasteTypes.includes(d));
  const initialProject = (params.get("project") ?? "residential") as ProjectType;

  const [zip, setZip] = useState(initialZip);
  const [zipInput, setZipInput] = useState(initialZip);
  const [sizeOptions, setSizeOptions] = useState<SizeOption[]>([]);
  const [selectedSize, setSelectedSize] = useState<SizeOption | null>(null);
  const [debris, setDebris] = useState<string[]>(initialDebris);
  const [pricingState, setPricingState] = useState<
    "idle" | "loading" | "ok" | "unserviceable" | "no-pricing" | "error"
  >("idle");
  const [step, setStep] = useState<Step>("details");
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<{ orderNumber: string; total: number } | null>(
    null,
  );

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      companyName: "",
      address: "",
      projectType: projectTypeValues.includes(initialProject) ? initialProject : "residential",
      deliveryDate: "",
      timePreference: "any",
      placementNotes: "",
      streetPermitNeeded: false,
    },
  });

  const loadPricing = async (zipToLoad: string) => {
    if (!/^\d{5}$/.test(zipToLoad)) {
      toast.error("Please enter a valid 5-digit ZIP code.");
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
      const options = await fetchSizeOptions(zipToLoad);
      if (options.length === 0) {
        setPricingState("no-pricing");
        return;
      }
      setSizeOptions(options);
      const preselect = initialSize ? options.find((o) => o.size_yards === initialSize) : null;
      setSelectedSize(preselect ?? options[0]);
      setPricingState("ok");
    } catch {
      setPricingState("error");
      toast.error("We couldn't load pricing. Please try again.");
    }
  };

  useEffect(() => {
    if (/^\d{5}$/.test(initialZip)) {
      void loadPricing(initialZip);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pricing = useMemo(
    () => (selectedSize ? computePricing(selectedSize.base_price, selectedSize.tax_rate) : null),
    [selectedSize],
  );

  const toggleDebris = (type: string) =>
    setDebris((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));

  const goToReview = form.handleSubmit(() => {
    if (!selectedSize) {
      toast.error("Please select a dumpster size.");
      return;
    }
    setStep("review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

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
      setStep("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("We couldn't place your order. Please try again or call us.");
    } finally {
      setSubmitting(false);
    }
  };

  const values = form.getValues();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-12 md:py-16 max-w-3xl">
        {step !== "done" && (
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
              Book Your Dumpster
            </h1>
            <p className="text-muted-foreground">
              Transparent pricing, online ordering, no surprises.
            </p>
          </div>
        )}

        {/* CONFIRMATION */}
        {step === "done" && orderResult ? (
          <div className="bg-card border border-border rounded-xl p-8 md:p-10 text-center shadow-lg">
            <CheckCircle className="h-14 w-14 text-primary mx-auto mb-4" />
            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Order Confirmed!</h1>
            <p className="text-muted-foreground mb-6">
              Thanks, {values.customerName.split(" ")[0]}. We've received your booking and will
              reach out shortly to confirm delivery.
            </p>
            <div className="inline-flex flex-col items-center gap-1 bg-background border border-border rounded-lg px-8 py-5 mb-6">
              <span className="text-xs uppercase tracking-wide text-muted-foreground">
                Order Number
              </span>
              <span className="text-2xl font-bold text-primary">{orderResult.orderNumber}</span>
            </div>
            <div className="max-w-sm mx-auto text-left text-sm text-muted-foreground space-y-1 mb-8">
              <div className="flex justify-between">
                <span>{selectedSize?.size_yards}-Yard Dumpster</span>
                <span className="text-foreground font-medium">{formatCurrency(orderResult.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery to</span>
                <span className="text-foreground font-medium text-right">
                  {values.address}, {zip}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Delivery date</span>
                <span className="text-foreground font-medium">{values.deliveryDate}</span>
              </div>
            </div>
            <Link to="/">
              <Button className="font-bold">Back to Home</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* STEP INDICATOR */}
            <div className="flex items-center justify-center gap-3 mb-8 text-sm">
              <span
                className={
                  step === "details" ? "font-bold text-primary" : "text-muted-foreground"
                }
              >
                1. Details
              </span>
              <span className="text-muted-foreground">→</span>
              <span
                className={step === "review" ? "font-bold text-primary" : "text-muted-foreground"}
              >
                2. Review &amp; Confirm
              </span>
            </div>

            {step === "details" && (
              <form onSubmit={goToReview} className="space-y-8">
                {/* ZIP + size selection */}
                <section className="bg-card border border-border rounded-xl p-6">
                  <h2 className="text-lg font-bold text-foreground mb-4">1. Choose your dumpster</h2>
                  <div className="flex flex-wrap items-end gap-3 mb-5">
                    <div className="flex-1 min-w-[160px]">
                      <Label htmlFor="zip" className="text-xs uppercase tracking-wide">
                        Delivery ZIP code
                      </Label>
                      <Input
                        id="zip"
                        inputMode="numeric"
                        maxLength={5}
                        placeholder="00000"
                        value={zipInput}
                        onChange={(e) => setZipInput(e.target.value.replace(/\D/g, "").slice(0, 5))}
                        className="mt-1 bg-background"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => loadPricing(zipInput)}
                      disabled={pricingState === "loading"}
                    >
                      {pricingState === "loading" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Check availability"
                      )}
                    </Button>
                  </div>

                  {pricingState === "unserviceable" && (
                    <div className="flex items-start gap-3 text-sm text-muted-foreground bg-background border border-border rounded-lg p-4">
                      <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                      <p>
                        We don't service <strong>{zip}</strong> yet. Call{" "}
                        <a href="tel:8885551234" className="text-primary font-medium">
                          (888) 555-1234
                        </a>{" "}
                        and we'll do our best to help.
                      </p>
                    </div>
                  )}
                  {pricingState === "no-pricing" && (
                    <p className="text-sm text-muted-foreground">
                      No online pricing for {zip} yet — please call{" "}
                      <a href="tel:8885551234" className="text-primary font-medium">
                        (888) 555-1234
                      </a>
                      .
                    </p>
                  )}
                  {pricingState === "error" && (
                    <p className="text-sm text-destructive">
                      Something went wrong loading pricing. Please try again.
                    </p>
                  )}

                  {pricingState === "ok" && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {sizeOptions.map((opt) => {
                        const active = selectedSize?.size_yards === opt.size_yards;
                        return (
                          <button
                            key={opt.size_yards}
                            type="button"
                            onClick={() => setSelectedSize(opt)}
                            className={`rounded-lg border p-4 text-center transition-colors ${
                              active
                                ? "border-primary bg-primary/10"
                                : "border-border bg-background hover:border-primary/60"
                            }`}
                          >
                            <p className="text-xl font-bold text-foreground">{opt.size_yards} yd</p>
                            <p className="text-sm text-primary font-semibold">
                              {formatCurrency(opt.base_price)}
                            </p>
                            {opt.rental_period_days ? (
                              <p className="text-[11px] text-muted-foreground mt-1">
                                {opt.rental_period_days}-day rental
                              </p>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Debris types */}
                  <div className="mt-6">
                    <Label className="text-xs uppercase tracking-wide">What are you throwing away?</Label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 mt-2">
                      {wasteTypes.map((type) => (
                        <label
                          key={type}
                          className="flex items-center gap-2 cursor-pointer text-sm text-foreground"
                        >
                          <Checkbox
                            checked={debris.includes(type)}
                            onCheckedChange={() => toggleDebris(type)}
                          />
                          {type}
                        </label>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Project + schedule */}
                <section className="bg-card border border-border rounded-xl p-6">
                  <h2 className="text-lg font-bold text-foreground mb-4">2. Project &amp; schedule</h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs uppercase tracking-wide">Project type</Label>
                      <Select
                        value={form.watch("projectType")}
                        onValueChange={(v) => form.setValue("projectType", v as ProjectType)}
                      >
                        <SelectTrigger className="mt-1 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PROJECT_TYPES.map((p) => (
                            <SelectItem key={p.value} value={p.value}>
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="deliveryDate" className="text-xs uppercase tracking-wide">
                        Delivery date
                      </Label>
                      <Input
                        id="deliveryDate"
                        type="date"
                        min={minDate}
                        className="mt-1 bg-background"
                        {...form.register("deliveryDate")}
                      />
                      {form.formState.errors.deliveryDate && (
                        <p className="text-xs text-destructive mt-1">
                          {form.formState.errors.deliveryDate.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wide">Preferred time</Label>
                      <Select
                        value={form.watch("timePreference")}
                        onValueChange={(v) => form.setValue("timePreference", v)}
                      >
                        <SelectTrigger className="mt-1 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TIME_PREFERENCES.map((t) => (
                            <SelectItem key={t.value} value={t.value}>
                              {t.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </section>

                {/* Contact + address */}
                <section className="bg-card border border-border rounded-xl p-6">
                  <h2 className="text-lg font-bold text-foreground mb-4">3. Your details</h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="customerName" className="text-xs uppercase tracking-wide">
                        Full name
                      </Label>
                      <Input id="customerName" className="mt-1 bg-background" {...form.register("customerName")} />
                      {form.formState.errors.customerName && (
                        <p className="text-xs text-destructive mt-1">
                          {form.formState.errors.customerName.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="customerPhone" className="text-xs uppercase tracking-wide">
                        Phone
                      </Label>
                      <Input
                        id="customerPhone"
                        type="tel"
                        className="mt-1 bg-background"
                        {...form.register("customerPhone")}
                      />
                      {form.formState.errors.customerPhone && (
                        <p className="text-xs text-destructive mt-1">
                          {form.formState.errors.customerPhone.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="customerEmail" className="text-xs uppercase tracking-wide">
                        Email <span className="text-muted-foreground normal-case">(optional)</span>
                      </Label>
                      <Input
                        id="customerEmail"
                        type="email"
                        className="mt-1 bg-background"
                        {...form.register("customerEmail")}
                      />
                      {form.formState.errors.customerEmail && (
                        <p className="text-xs text-destructive mt-1">
                          {form.formState.errors.customerEmail.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="companyName" className="text-xs uppercase tracking-wide">
                        Company <span className="text-muted-foreground normal-case">(optional)</span>
                      </Label>
                      <Input id="companyName" className="mt-1 bg-background" {...form.register("companyName")} />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="address" className="text-xs uppercase tracking-wide">
                        Delivery address
                      </Label>
                      <Input
                        id="address"
                        placeholder="Street address"
                        className="mt-1 bg-background"
                        {...form.register("address")}
                      />
                      {form.formState.errors.address && (
                        <p className="text-xs text-destructive mt-1">
                          {form.formState.errors.address.message}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <DrivewayFitChecker
                        sizeYards={selectedSize?.size_yards}
                        availableSizes={sizeOptions.map((o) => o.size_yards)}
                        onApply={(summary) =>
                          form.setValue("placementNotes", summary, { shouldDirty: true })
                        }
                        className="bg-background"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="placementNotes" className="text-xs uppercase tracking-wide">
                        Placement notes{" "}
                        <span className="text-muted-foreground normal-case">(optional)</span>
                      </Label>
                      <Textarea
                        id="placementNotes"
                        rows={3}
                        placeholder="e.g. place on the left side of the driveway"
                        className="mt-1 bg-background"
                        {...form.register("placementNotes")}
                      />
                    </div>
                    <label className="sm:col-span-2 flex items-center gap-2 cursor-pointer text-sm text-foreground">
                      <Checkbox
                        checked={form.watch("streetPermitNeeded")}
                        onCheckedChange={(c) => form.setValue("streetPermitNeeded", c === true)}
                      />
                      The dumpster will be placed on a public street (may require a permit)
                    </label>
                  </div>
                </section>

                <Button
                  type="submit"
                  className="w-full font-bold text-base py-6"
                  disabled={pricingState !== "ok" || !selectedSize}
                >
                  Review Order
                </Button>
              </form>
            )}

            {step === "review" && selectedSize && pricing && (
              <div className="space-y-6">
                <section className="bg-card border border-border rounded-xl p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <Truck className="h-6 w-6 text-primary" />
                    <h2 className="text-lg font-bold text-foreground">
                      {selectedSize.size_yards}-Yard Dumpster
                    </h2>
                  </div>
                  <dl className="text-sm divide-y divide-border">
                    <div className="flex justify-between py-2">
                      <dt className="text-muted-foreground">Base price</dt>
                      <dd className="text-foreground">{formatCurrency(pricing.basePrice)}</dd>
                    </div>
                    {pricing.taxAmount > 0 && (
                      <div className="flex justify-between py-2">
                        <dt className="text-muted-foreground">
                          Tax ({(pricing.taxRate * 100).toFixed(2)}%)
                        </dt>
                        <dd className="text-foreground">{formatCurrency(pricing.taxAmount)}</dd>
                      </div>
                    )}
                    {selectedSize.tonnage_included != null && (
                      <div className="flex justify-between py-2">
                        <dt className="text-muted-foreground">Included tonnage</dt>
                        <dd className="text-foreground">{selectedSize.tonnage_included} tons</dd>
                      </div>
                    )}
                    {selectedSize.rental_period_days != null && (
                      <div className="flex justify-between py-2">
                        <dt className="text-muted-foreground">Rental period</dt>
                        <dd className="text-foreground">{selectedSize.rental_period_days} days</dd>
                      </div>
                    )}
                    <div className="flex justify-between py-3 text-base font-bold">
                      <dt className="text-foreground">Estimated total</dt>
                      <dd className="text-primary">{formatCurrency(pricing.total)}</dd>
                    </div>
                  </dl>
                </section>

                <section className="bg-card border border-border rounded-xl p-6 text-sm space-y-2">
                  <h2 className="text-lg font-bold text-foreground mb-3">Delivery details</h2>
                  <Row label="Name" value={values.customerName} />
                  <Row label="Phone" value={values.customerPhone} />
                  {values.customerEmail ? <Row label="Email" value={values.customerEmail} /> : null}
                  {values.companyName ? <Row label="Company" value={values.companyName} /> : null}
                  <Row label="Address" value={`${values.address}, ${zip}`} />
                  <Row
                    label="Project"
                    value={PROJECT_TYPES.find((p) => p.value === values.projectType)?.label ?? ""}
                  />
                  <Row label="Debris" value={debris.length ? debris.join(", ") : "General Waste"} />
                  <Row label="Delivery date" value={values.deliveryDate} />
                  <Row
                    label="Preferred time"
                    value={
                      TIME_PREFERENCES.find((t) => t.value === values.timePreference)?.label ?? "Any time"
                    }
                  />
                  {values.placementNotes ? <Row label="Placement" value={values.placementNotes} /> : null}
                  {values.streetPermitNeeded ? <Row label="Street placement" value="Yes" /> : null}
                </section>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="sm:flex-1"
                    onClick={() => setStep("details")}
                    disabled={submitting}
                  >
                    <ArrowLeft className="h-4 w-4 mr-1" /> Edit details
                  </Button>
                  <Button
                    type="button"
                    className="sm:flex-1 font-bold"
                    onClick={placeOrder}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" /> Placing order…
                      </>
                    ) : (
                      `Place Order · ${formatCurrency(pricing.total)}`
                    )}
                  </Button>
                </div>
                <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
                  <Phone className="h-3 w-3" /> Prefer to book by phone? Call (888) 555-1234
                </p>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-4">
    <span className="text-muted-foreground shrink-0">{label}</span>
    <span className="text-foreground text-right">{value}</span>
  </div>
);

export default Book;

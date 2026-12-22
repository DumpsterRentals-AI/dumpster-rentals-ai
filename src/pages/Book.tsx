import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CalendarPlus,
  CheckCircle,
  CreditCard,
  Loader2,
  Lock,
  XCircle,
  Truck,
  ArrowLeft,
  Mail,
  Ruler,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PlacementTool from "@/components/PlacementTool";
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
import { business } from "@/config/business";
import {
  CUSTOMER_TYPES,
  DEADLINE_OPTIONS,
  KEEP_DAY_OPTIONS,
  PROJECT_TYPES,
  SPOT_CLEAR_TEXT,
  TIME_PREFERENCES,
  type ProjectType,
  type SizeOption,
  buildOrderNotes,
  computePricing,
  fetchSizeOptions,
  formatCurrency,
  isServiceable,
  readHelperHandoff,
  submitBooking,
} from "@/lib/booking";
import { checkoutEnabled, formatMoney, readOrderSummary, savedCardNotice, saveOrderSummary } from "@/lib/payments";
import { downloadCalendar } from "@/lib/size-helper/calendar";
import { readQuoteHandoff } from "@/lib/quote-handoff";
import { DEFAULT_WASTE_TYPE, currentWasteTypes } from "@/lib/debris-types";
import WasteTypePicker from "@/components/WasteTypePicker";
import AddressAutocomplete from "@/components/AddressAutocomplete";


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
  keepDays: z.string(),
  deadline: z.string(),
  customerType: z.enum(CUSTOMER_TYPES),
  spotClear: z.boolean().refine((v) => v, "Please confirm the spot will be clear."),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

type Step = "details" | "review" | "done";

const Book = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const initialZip = (params.get("zip") ?? "").replace(/\D/g, "").slice(0, 5);
  const initialSize = Number(params.get("size")?.replace(/\D/g, "")) || null;
  const initialDebris = currentWasteTypes((params.get("debris") ?? "").split(","));
  const initialProject = (params.get("project") ?? "residential") as ProjectType;
  // The street address typed on the quote form, if the customer came from there.
  const initialAddress = (params.get("address") ?? "").trim().slice(0, 120);
  // The plan the size helper saved for this tab, if the customer came from there.
  const [handoff] = useState(() => (params.get("from") === "helper" ? readHelperHandoff() : null));
  // The street address given to the quote form, if the customer came from there with this ZIP.
  const [quotedAddress] = useState(() =>
    params.get("from") === "quote" ? (readQuoteHandoff(initialZip)?.address ?? "") : "",
  );
  // From the size helper, the quote page, or the address in the link, in that order.
  const startAddress = handoff?.address ?? (quotedAddress || initialAddress);
  // The helper already covered the spot, so the checker stays folded until asked for.
  const [showChecker, setShowChecker] = useState(!handoff?.placementNotes);
  // The street address as last finished typing, so the aerial photo is not looked up on every keystroke.
  const [mapAddress, setMapAddress] = useState(startAddress);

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
      address: startAddress,
      projectType: projectTypeValues.includes(initialProject) ? initialProject : "residential",
      deliveryDate: "",
      timePreference: "any",
      placementNotes: handoff?.placementNotes ?? "",
      streetPermitNeeded: handoff?.streetPlacement ?? false,
      keepDays: "10",
      deadline: "none",
      customerType: "Homeowner",
      spotClear: false,
    },
  });

  // Card payment is offered only when it is set up. Otherwise booking works as it always has.
  const { data: payOnline = false } = useQuery({
    queryKey: ["checkout-enabled"],
    queryFn: checkoutEnabled,
    enabled: pricingState === "ok",
    staleTime: 5 * 60_000,
    retry: false,
  });
  // An order saved earlier in this tab that still needs paying, so the customer doesn't book it twice.
  const [unpaidOrder] = useState(() => {
    const saved = readOrderSummary();
    return saved && !saved.paid ? saved : null;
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
        placementNotes:
          buildOrderNotes({
            placementNotes: v.placementNotes,
            customerType: v.customerType,
            keepDays: Number(v.keepDays),
            includedDays: selectedSize.rental_period_days,
            deadline: v.deadline === "none" ? "" : v.deadline,
            loadSummary: handoff?.loadSummary,
            flaggedItems: handoff?.flaggedItems,
            spotConfirmedClear: v.spotClear,
          }) || undefined,
        streetPermitNeeded: v.streetPermitNeeded,
      });
      if (payOnline && result.orderId) {
        saveOrderSummary({
          orderId: result.orderId,
          ...(result.checkoutToken ? { token: result.checkoutToken } : {}),
          orderNumber: result.orderNumber,
          total: result.total,
          sizeYards: selectedSize.size_yards,
          deliveryDate: v.deliveryDate,
          rentalDays: selectedSize.rental_period_days ?? Number(v.keepDays),
          spot: v.streetPermitNeeded ? "street" : "driveway",
        });
        // The order is saved. The payment page takes it from here, and replaces
        // this page in the history so Back can't lead to booking it twice.
        // The order's secret rides along in case this browser blocks tab storage.
        navigate(`/order/payment?order=${result.orderId}`, {
          replace: true,
          state: { start: true, token: result.checkoutToken },
        });
        return;
      }
      setOrderResult(result);
      setStep("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error(`We couldn't place your order. Please try again, or email ${business.email}.`);
    } finally {
      setSubmitting(false);
    }
  };

  const values = form.getValues();
  // Amounts that will be charged to a card are shown to the cent.
  const price = payOnline ? formatMoney : formatCurrency;
  const keepDays = Number(form.watch("keepDays"));
  const includedDays = selectedSize?.rental_period_days ?? null;

  const saveCalendar = () => {
    if (!selectedSize || !orderResult) return;
    const saved = downloadCalendar({
      deliveryDay: values.deliveryDate,
      rentalDays: includedDays ?? keepDays,
      sizeName: `${selectedSize.size_yards} yard`,
      spot: values.streetPermitNeeded ? "street" : "driveway",
      orderNumber: orderResult.orderNumber,
    });
    if (!saved) toast.error("We couldn't create the calendar file.");
  };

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
            <CheckCircle className="h-14 w-14 text-ok mx-auto mb-4" />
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
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button variant="outline" className="font-semibold" onClick={saveCalendar}>
                <CalendarPlus /> Add delivery and pickup to my calendar
              </Button>
              <Button className="font-bold" asChild>
                <Link to="/">Back to Home</Link>
              </Button>
            </div>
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
                {unpaidOrder ? (
                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-warn-soft p-4 text-sm">
                    <CreditCard className="h-5 w-5 shrink-0 text-warn" />
                    <p className="flex-1 min-w-[200px] text-foreground">
                      <span className="font-semibold">Order {unpaidOrder.orderNumber} is saved but not paid yet.</span>{" "}
                      No need to book it again.
                    </p>
                    <Button type="button" variant="outline" size="sm" className="font-semibold" asChild>
                      <Link to={`/order/payment?order=${unpaidOrder.orderId}`}>Finish paying</Link>
                    </Button>
                  </div>
                ) : null}
                {handoff ? (
                  <div className="flex gap-3 rounded-xl border border-border bg-secondary p-4 text-sm">
                    <Ruler className="h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <p className="font-semibold text-secondary-foreground">From the size helper</p>
                      {handoff.loadSummary && <p className="text-foreground">{handoff.loadSummary}</p>}
                      {handoff.flaggedItems?.length ? (
                        <p className="text-foreground">Flagged items: {handoff.flaggedItems.join(", ")}</p>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-sm text-muted-foreground">
                    Not sure which size?{" "}
                    <Link to="/size-helper" className="font-semibold text-primary hover:underline">
                      Use the size helper first
                    </Link>
                    .
                  </p>
                )}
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
                        We don't service <strong>{zip}</strong> yet. Email{" "}
                        <a href={`mailto:${business.mailto}`} className="text-primary font-medium hover:underline">
                          {business.email}
                        </a>{" "}
                        and we'll do our best to help.
                      </p>
                    </div>
                  )}
                  {pricingState === "no-pricing" && (
                    <p className="text-sm text-muted-foreground">
                      We can't take online orders for {zip} yet. Email{" "}
                      <a href={`mailto:${business.mailto}`} className="text-primary font-medium hover:underline">
                        {business.email}
                      </a>{" "}
                      and we'll confirm your price and book it for you. You can also{" "}
                      <Link to="/quote" className="text-primary font-medium hover:underline">
                        check an estimated price
                      </Link>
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
                            aria-pressed={active}
                            onClick={() => setSelectedSize(opt)}
                            className={`rounded-lg border p-4 text-center transition-colors ${
                              active
                                ? "border-primary bg-secondary"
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
                    <WasteTypePicker selected={debris} onToggle={toggleDebris} className="mt-2" />
                  </div>
                </section>

                {/* Project + schedule */}
                <section className="bg-card border border-border rounded-xl p-6">
                  <h2 className="text-lg font-bold text-foreground mb-4">2. Project &amp; schedule</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    <div>
                      <Label className="text-xs uppercase tracking-wide">How long do you expect to need it?</Label>
                      <Select value={form.watch("keepDays")} onValueChange={(v) => form.setValue("keepDays", v)}>
                        <SelectTrigger className="mt-1 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {KEEP_DAY_OPTIONS.map((d) => (
                            <SelectItem key={d} value={String(d)}>
                              About {d} days
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {includedDays != null && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {keepDays > includedDays
                            ? `Your price includes ${includedDays} days. We'll confirm the extra days with you before delivery.`
                            : `Your price includes ${includedDays} days.`}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wide">Any deadline?</Label>
                      <Select value={form.watch("deadline")} onValueChange={(v) => form.setValue("deadline", v)}>
                        <SelectTrigger className="mt-1 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No deadline</SelectItem>
                          {DEADLINE_OPTIONS.map((d) => (
                            <SelectItem key={d} value={d}>
                              {d}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <Label className="text-xs uppercase tracking-wide">I am a</Label>
                      <div className="mt-1 grid grid-cols-2 gap-2 max-w-sm">
                        {CUSTOMER_TYPES.map((type) => {
                          const active = form.watch("customerType") === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              aria-pressed={active}
                              onClick={() => form.setValue("customerType", type)}
                              className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                                active
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background text-foreground hover:border-primary"
                              }`}
                            >
                              {type}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Contact + address */}
                <section className="bg-card border border-border rounded-xl p-6">
                  <h2 className="text-lg font-bold text-foreground mb-4">3. Your details</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      <AddressAutocomplete
                        id="address"
                        placeholder="Street address"
                        className="mt-1"
                        value={form.watch("address") ?? ""}
                        onChange={(text) => form.setValue("address", text, { shouldDirty: true, shouldValidate: form.formState.isSubmitted })}
                        onBlur={(text) => setMapAddress(text.trim())}
                        onPick={(picked) => {
                          // The ZIP is asked for separately on this page, so keep only the street here.
                          const street = picked.street || picked.label;
                          form.setValue("address", street, { shouldDirty: true, shouldValidate: true });
                          setMapAddress(street);
                        }}
                        pickedText={(picked) => picked.street || picked.label}
                      />
                      {form.formState.errors.address && (
                        <p className="text-xs text-destructive mt-1">
                          {form.formState.errors.address.message}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      {showChecker ? (
                        <PlacementTool
                          address={mapAddress && zip ? `${mapAddress}, ${zip}` : ""}
                          sizeYards={selectedSize?.size_yards}
                          availableSizes={sizeOptions.map((o) => o.size_yards)}
                          onApply={(summary, info) => {
                            form.setValue("placementNotes", summary, { shouldDirty: true });
                            if (info.spot === "street") {
                              form.setValue("streetPermitNeeded", true, { shouldDirty: true });
                            }
                          }}
                          className="bg-background"
                        />
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Your spot from the size helper is in the placement notes below.{" "}
                          <button
                            type="button"
                            className="font-semibold text-primary hover:underline"
                            onClick={() => setShowChecker(true)}
                          >
                            Check a different spot
                          </button>
                        </p>
                      )}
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

                <div>
                  <label className="flex items-start gap-2 cursor-pointer text-sm text-foreground">
                    <Checkbox
                      className="mt-0.5"
                      checked={form.watch("spotClear")}
                      onCheckedChange={(c) => form.setValue("spotClear", c === true, { shouldValidate: true })}
                    />
                    {SPOT_CLEAR_TEXT}
                  </label>
                  {form.formState.errors.spotClear && (
                    <p className="text-xs text-destructive mt-1">{form.formState.errors.spotClear.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="cta"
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
                      <dd className="text-foreground">{price(pricing.basePrice)}</dd>
                    </div>
                    {pricing.taxAmount > 0 && (
                      <div className="flex justify-between py-2">
                        <dt className="text-muted-foreground">
                          Tax ({(pricing.taxRate * 100).toFixed(2)}%)
                        </dt>
                        <dd className="text-foreground">{price(pricing.taxAmount)}</dd>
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
                      <dt className="text-foreground">{payOnline ? "Due today" : "Estimated total"}</dt>
                      <dd className="text-primary">{price(pricing.total)}</dd>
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
                  <Row label="Debris" value={debris.length ? debris.join(", ") : DEFAULT_WASTE_TYPE} />
                  <Row label="Delivery date" value={values.deliveryDate} />
                  <Row
                    label="Preferred time"
                    value={
                      TIME_PREFERENCES.find((t) => t.value === values.timePreference)?.label ?? "Any time"
                    }
                  />
                  <Row label="Keeping it" value={`About ${values.keepDays} days`} />
                  {values.deadline !== "none" ? <Row label="Deadline" value={values.deadline} /> : null}
                  <Row label="Ordering as" value={values.customerType} />
                  {values.placementNotes ? <Row label="Placement" value={values.placementNotes} /> : null}
                  {values.streetPermitNeeded ? <Row label="Street placement" value="Yes" /> : null}
                  {handoff?.flaggedItems?.length ? (
                    <Row label="Flagged items" value={handoff.flaggedItems.join(", ")} />
                  ) : null}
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
                    variant="cta"
                    className="sm:flex-1 font-bold"
                    onClick={placeOrder}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />{" "}
                        {payOnline ? "Saving your order…" : "Placing order…"}
                      </>
                    ) : payOnline ? (
                      <>
                        <Lock className="h-4 w-4" /> Continue to payment · {price(pricing.total)}
                      </>
                    ) : (
                      `Place Order · ${formatCurrency(pricing.total)}`
                    )}
                  </Button>
                </div>
                {payOnline ? (
                  <p className="text-center text-xs text-muted-foreground">
                    Next you'll pay by card on Stripe's secure page. This site never sees your card number.
                  </p>
                ) : null}
                {payOnline && savedCardNotice(selectedSize) ? (
                  <p className="text-center text-xs text-muted-foreground">{savedCardNotice(selectedSize)}</p>
                ) : null}
                <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
                  <Mail className="h-3 w-3" /> Questions before you book? Email{" "}
                  <a href={`mailto:${business.mailto}`} className="text-primary font-medium hover:underline">
                    {business.email}
                  </a>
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

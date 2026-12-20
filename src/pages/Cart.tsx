import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Check, Loader2, Mail, Ruler, Search, ShoppingCart, XCircle } from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AddressAutocomplete from "@/components/AddressAutocomplete";
import WasteTypePicker from "@/components/WasteTypePicker";
import DumpsterDiagram from "@/components/DumpsterDiagram";
import { supabase } from "@/integrations/supabase/client";
import { business } from "@/config/business";
import { suggestAddresses, zipInText, type AddressSuggestion } from "@/lib/address-suggest";
import { currentWasteTypes, mapWasteTypesToDb } from "@/lib/debris-types";
import { emailToBookHref, getQuote, type QuotedSize } from "@/lib/quote-pricing";
import { fetchSizeOptions, formatCurrency, type SizeOption } from "@/lib/booking";
import { formatDims, getSize, hasSize } from "@/lib/dumpster-sizes";

type Status = "idle" | "loading" | "ok" | "unserviceable" | "no-pricing" | "error";

type Found = {
  zip: string;
  street: string;
  sizes: QuotedSize[];
  /** Rental days and included weight per size, when the price list has them. */
  included: Map<number, SizeOption>;
  estimatedFrom?: string;
};

const STEPS = ["Enter an address", "Select your debris", "Search dumpsters", "Add to cart"];

/** A numbered heading for one of the three stages of an order. */
const Stage = ({ n, title, active }: { n: number; title: string; active: boolean }) => (
  <div className="flex items-center gap-3">
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
        active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
      }`}
    >
      {n}
    </span>
    <h2 className={`text-lg md:text-xl font-bold ${active ? "text-foreground" : "text-muted-foreground"}`}>{title}</h2>
  </div>
);

/**
 * The cart: the first stage of an order. The customer gives the address and
 * what they are throwing away, sees the dumpsters and prices for that address,
 * and adds one to the cart. Delivery details and payment follow on /book.
 */
const Cart = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [address, setAddress] = useState(() => (params.get("address") ?? "").trim().slice(0, 160));
  const [picked, setPicked] = useState<AddressSuggestion | null>(null);
  const [debris, setDebris] = useState<string[]>(() => currentWasteTypes((params.get("debris") ?? "").split(",")));
  const [status, setStatus] = useState<Status>("idle");
  const [found, setFound] = useState<Found | null>(null);
  const [inCart, setInCart] = useState<number | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = `Cart | ${business.name}`;
  }, []);

  // A changed address or waste type makes the prices on screen out of date.
  const reset = () => {
    setStatus("idle");
    setFound(null);
    setInCart(null);
  };

  const search = async () => {
    if (address.trim().length < 5) {
      toast.error("Please enter the delivery address.");
      return;
    }
    if (debris.length === 0) {
      toast.error("Please choose what you are throwing away.");
      return;
    }
    setStatus("loading");
    setFound(null);
    setInCart(null);
    try {
      // Prices go by ZIP: take it from the picked address, the typed text, or one last lookup.
      let chosen = picked && picked.label === address ? picked : null;
      let zip = chosen?.zip || zipInText(address);
      if (!zip) {
        chosen = (await suggestAddresses(address))[0] ?? null;
        zip = chosen?.zip ?? "";
      }
      if (!zip) {
        setStatus("idle");
        toast.error("We couldn't find that address. Pick it from the list, or add the ZIP code.");
        return;
      }
      const street = chosen?.street || address.split(",")[0].trim();

      await supabase.from("quote_requests").insert({ zip_code: zip, debris_type: debris.join(", ") });

      const { data: served } = await supabase.from("service_zip_codes").select("zip").eq("zip", zip).limit(1);
      if (!served || served.length === 0) {
        setFound({ zip, street, sizes: [], included: new Map() });
        setStatus("unserviceable");
        return;
      }
      const [pricing, options] = await Promise.all([
        getQuote(zip, mapWasteTypesToDb(debris)),
        fetchSizeOptions(zip).catch(() => [] as SizeOption[]),
      ]);
      const sizes = (pricing?.sizes ?? []).filter((s) => hasSize(s.size_yards));
      setFound({
        zip,
        street,
        sizes,
        included: new Map(options.map((o) => [o.size_yards, o])),
        estimatedFrom: pricing?.estimated
          ? `${pricing.pricingZip}${pricing.referenceCity ? ` (${pricing.referenceCity})` : ""}`
          : undefined,
      });
      setStatus(sizes.length > 0 ? "ok" : "no-pricing");
      const wanted = Number(params.get("size")?.replace(/\D/g, ""));
      if (sizes.some((s) => s.size_yards === wanted && s.bookable)) setInCart(wanted);
      window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch {
      setStatus("error");
      toast.error("Something went wrong. Please try again.");
    }
  };

  // Arriving from the home page with both answers already given: search straight away.
  useEffect(() => {
    if (address.trim().length >= 5 && debris.length > 0) void search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stepsDone = [address.trim().length >= 5, debris.length > 0, status === "ok", inCart !== null];
  const current = stepsDone.indexOf(false);
  // Prices are on screen but none of them can be ordered on the booking page.
  const emailOnly = !!found?.sizes.length && found.sizes.every((size) => !size.bookable);

  const goOn = () => {
    if (!found || inCart === null) return;
    const q = new URLSearchParams({ zip: found.zip, size: String(inCart), debris: debris.join(","), address: found.street });
    navigate(`/book?${q.toString()}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-8 md:py-12">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
          <div className="min-w-0">
            <div className="mb-8 flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <ShoppingCart className="h-7 w-7" aria-hidden="true" />
              </span>
              <h1 className="text-xl md:text-2xl font-extrabold leading-tight text-foreground">
                Dumpster rentals made easy.
                <br />
                Order online now.
              </h1>
            </div>

            <section aria-labelledby="stage-1" className="space-y-6">
              <div id="stage-1">
                <Stage n={1} title="Choose your dumpster" active />
              </div>

              <div>
                <label htmlFor="cart-address" className="block text-base font-bold text-primary">
                  1. Where do you need the dumpster?
                </label>
                <AddressAutocomplete
                  id="cart-address"
                  value={address}
                  onChange={(text) => {
                    setAddress(text);
                    setPicked(null);
                    if (status !== "idle") reset();
                  }}
                  onPick={setPicked}
                  placeholder="Enter project address"
                  className="mt-3"
                />
              </div>

              <div>
                <p className="text-base font-bold text-primary">2. What are you throwing away?</p>
                <WasteTypePicker
                  selected={debris}
                  onToggle={(name) => {
                    setDebris((prev) => (prev.includes(name) ? prev.filter((t) => t !== name) : [...prev, name]));
                    if (status !== "idle") reset();
                  }}
                  className="mt-3"
                />
                <p className="mt-3 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
                  Not sure what is allowed?{" "}
                  <Link to="/faqs" className="font-semibold text-primary hover:underline">
                    See the questions and answers
                  </Link>{" "}
                  on what can go in a dumpster.
                </p>
              </div>

              <button
                type="button"
                onClick={search}
                disabled={status === "loading"}
                className="flex min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-xl bg-cta px-8 py-3 text-base font-bold text-cta-foreground shadow-md transition-colors hover:bg-cta/90 disabled:opacity-50 sm:w-auto"
              >
                {status === "loading" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    Search available dumpsters <Search className="h-5 w-5" aria-hidden="true" />
                  </>
                )}
              </button>

              <div ref={resultsRef} className="scroll-mt-24" aria-live="polite">
                {status === "unserviceable" && (
                  <div className="rounded-2xl border border-border bg-card p-6 text-center">
                    <XCircle className="mx-auto mb-3 h-10 w-10 text-destructive" />
                    <h3 className="mb-2 text-lg font-bold text-foreground">Sorry, we don't service {found?.zip} yet</h3>
                    <p className="text-sm text-muted-foreground">
                      Email us at{" "}
                      <a href={`mailto:${business.mailto}`} className="font-medium text-primary hover:underline">
                        {business.email}
                      </a>{" "}
                      and we'll do our best to help.
                    </p>
                  </div>
                )}
                {status === "no-pricing" && (
                  <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                    No pricing is available for {found?.zip} yet. Email us at{" "}
                    <a href={`mailto:${business.mailto}`} className="font-medium text-primary hover:underline">
                      {business.email}
                    </a>{" "}
                    for a custom quote.
                  </p>
                )}
                {status === "error" && (
                  <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                    We couldn't load prices. Please search again.
                  </p>
                )}

                {status === "ok" && found && (
                  <div className="space-y-4">
                    <p className="text-base font-bold text-primary">3. Choose the best dumpster size for your project.</p>
                    {found.estimatedFrom && (
                      <p className="text-sm text-muted-foreground">
                        Prices estimated from nearby ZIP {found.estimatedFrom}. The final price may vary slightly for
                        your location.
                      </p>
                    )}
                    {emailOnly && (
                      <p className="text-sm text-foreground">
                        We can't take online orders for {found.zip} yet. Pick a size to email us, or write to{" "}
                        <a href={`mailto:${business.mailto}`} className="font-medium text-primary hover:underline">
                          {business.email}
                        </a>
                        , and we'll confirm your price and book it for you.
                      </p>
                    )}
                    {found.sizes.map(({ size_yards, min_price, bookable }) => {
                      const size = getSize(size_yards);
                      const extra = found.included.get(size_yards);
                      const chosen = inCart === size_yards;
                      return (
                        <article
                          key={size_yards}
                          className={`grid gap-4 rounded-2xl border-2 bg-card p-4 sm:grid-cols-[13rem_minmax(0,1fr)] sm:p-5 ${
                            chosen ? "border-primary" : "border-border"
                          }`}
                        >
                          <div className="flex items-center justify-center rounded-xl bg-muted/50 p-3">
                            <DumpsterDiagram yards={size_yards} labels={false} className="w-full max-w-[13rem]" />
                          </div>
                          <div className="flex min-w-0 flex-col">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                              <h3 className="text-xl font-extrabold text-foreground">{size_yards} Yard Roll Off</h3>
                              <p className="font-mono text-2xl font-bold text-foreground">
                                {formatCurrency(min_price)}
                              </p>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                              <span className="font-semibold text-foreground">Holds:</span> {size.bags} trash bags, or
                              about {size.pickupLoads} pickup truck loads
                            </p>
                            <p className="text-sm text-muted-foreground">
                              <span className="font-semibold text-foreground">Size:</span> {formatDims(size)}
                            </p>
                            {extra && (extra.rental_period_days || extra.tonnage_included) ? (
                              <p className="text-sm text-muted-foreground">
                                <span className="font-semibold text-foreground">What's included:</span>{" "}
                                {[
                                  extra.rental_period_days ? `${extra.rental_period_days}-day rental` : "",
                                  extra.tonnage_included ? `${extra.tonnage_included} tons of disposal` : "",
                                ]
                                  .filter(Boolean)
                                  .join(", ")}
                              </p>
                            ) : null}
                            <div className="mt-4 flex flex-wrap items-center gap-3">
                              {bookable ? (
                                <button
                                  type="button"
                                  aria-pressed={chosen}
                                  onClick={() => setInCart(chosen ? null : size_yards)}
                                  className={`inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-colors ${
                                    chosen
                                      ? "border-2 border-primary bg-accent text-foreground"
                                      : "bg-cta text-cta-foreground hover:bg-cta/90"
                                  }`}
                                >
                                  {chosen ? (
                                    <>
                                      <Check className="h-4 w-4" aria-hidden="true" /> In your cart
                                    </>
                                  ) : (
                                    "Add to cart"
                                  )}
                                </button>
                              ) : (
                                <a
                                  href={emailToBookHref({
                                    zip: found.zip,
                                    sizeYards: size_yards,
                                    price: min_price,
                                    street: found.street,
                                    wasteTypes: debris,
                                  })}
                                  className="inline-flex min-h-[2.75rem] items-center justify-center rounded-xl border-2 border-primary px-5 text-sm font-bold text-primary transition-colors hover:bg-secondary"
                                >
                                  Email to book
                                </a>
                              )}
                              <Link to={`/dumpster-sizes/${size_yards}-yard`} className="text-sm text-primary hover:underline">
                                View details
                              </Link>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                    <p className="text-xs text-muted-foreground">
                      Dumpster dimensions may vary slightly, but the volume is accurate. Prices are before tax and are
                      subject to change.
                    </p>
                    {!emailOnly && (
                      <button
                        type="button"
                        onClick={goOn}
                        disabled={inCart === null}
                        className="flex min-h-[3.25rem] w-full items-center justify-center rounded-xl bg-cta px-8 py-3 text-base font-bold text-cta-foreground shadow-md transition-colors hover:bg-cta/90 disabled:opacity-50 sm:w-auto"
                      >
                        Continue
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>

            <div className="mt-8 space-y-4 border-t border-border pt-6">
              <Stage n={2} title="Service info and placement" active={false} />
              <Stage n={3} title="Payment information" active={false} />
            </div>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h2 className="text-center text-lg font-bold leading-snug text-foreground">
                Select your dumpster in four easy steps
              </h2>
              <ol className="mt-5 grid grid-cols-4 gap-1">
                {STEPS.map((label, i) => (
                  <li key={label} className="relative flex flex-col items-center text-center">
                    {i > 0 && (
                      <span
                        aria-hidden="true"
                        className={`absolute right-1/2 top-[1.125rem] h-0.5 w-full -translate-y-1/2 ${
                          stepsDone[i - 1] ? "bg-primary" : "bg-border"
                        }`}
                      />
                    )}
                    <span
                      className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${
                        stepsDone[i]
                          ? "bg-primary text-primary-foreground"
                          : i === current
                            ? "border-2 border-primary bg-card text-foreground"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {stepsDone[i] ? <Check className="h-4 w-4" aria-label="Done" /> : i + 1}
                    </span>
                    <span className="mt-2 text-xs leading-tight text-muted-foreground">{label}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <Ruler className="h-8 w-8 shrink-0 text-black" aria-hidden="true" />
              <div>
                <h2 className="font-bold text-foreground">Not sure which size?</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tell the size helper about your project and it works out the dumpster that fits.
                </p>
                <Link
                  to="/size-helper"
                  className="mt-3 inline-flex min-h-[2.75rem] items-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-accent"
                >
                  Use the size helper
                </Link>
              </div>
            </div>

            <div className="flex gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <Mail className="h-8 w-8 shrink-0 text-black" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="font-bold text-foreground">Need a custom quote?</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Email{" "}
                  <a href={`mailto:${business.mailto}`} className="break-all font-medium text-primary hover:underline">
                    {business.email}
                  </a>
                  . {business.hours}.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Cart;

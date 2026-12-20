import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DumpsterDiagram from "@/components/DumpsterDiagram";
import DumpsterScene3D from "@/components/DumpsterScene3D";
import PlacementTool, { type SpotInfo } from "@/components/PlacementTool";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { business } from "@/config/business";
import type { WasteType } from "@/lib/debris-types";
import { HELPER_SIZES, formatDims } from "@/lib/dumpster-sizes";
import { useStartingPrices } from "@/lib/starting-prices";
import {
  fetchSizeOptions,
  formatCurrency,
  isServiceable,
  saveHelperHandoff,
  type ProjectType,
  type SizeOption,
} from "@/lib/booking";
import {
  EXAMPLE_DESCRIPTIONS,
  PROJECTS,
  assess,
  defaultArgs,
  formatAmount,
  getProject,
  guessEstimate,
  pickSize,
  stepFor,
  type Estimate,
  type FillLevel,
  type ProjectArgs,
  type ProjectKey,
} from "@/lib/size-helper/projects";
import {
  QUICK_ITEMS,
  addItems,
  catalogItem,
  itemTotals,
  itemsEstimate,
  makeItem,
  parseItems,
  type ListedItem,
} from "@/lib/size-helper/items";
import { RESTRICTED_ITEMS, flagsForNames, restrictedById } from "@/lib/size-helper/restricted";
import {
  MAX_DESCRIPTION_CHARS,
  MAX_ITEM_TEXT_CHARS,
  fetchAiEstimate,
  fetchAiItems,
  shrinkPhoto,
} from "@/lib/size-helper/ai";

const STEPS = ["Project", "Size", "Spot", "Items", "Book"] as const;
type Mode = "pick" | "describe" | "items";

const MODES: Array<{ id: Mode; label: string }> = [
  { id: "pick", label: "Pick a project" },
  { id: "describe", label: "Describe it" },
  { id: "items", label: "List your items" },
];

/** Waste types the booking form understands, by project. */
const DEBRIS_FOR: Record<ProjectKey, WasteType[]> = {
  kitchen: ["Construction Debris"],
  bath: ["Construction Debris"],
  roof: ["Construction Debris"],
  garage: ["Mixed Household Trash"],
  house: ["Mixed Household Trash"],
  floor: ["Construction Debris"],
  deck: ["Construction Debris"],
  yard: ["Yard Waste"],
  concrete: ["Heavy Stuff"],
  move: ["Mixed Household Trash"],
};

const LEVEL_STYLE: Record<FillLevel, { badge: string; bar: string; text: string }> = {
  ok: { badge: "bg-ok-soft text-ok border-ok/30", bar: "bg-ok", text: "text-ok" },
  warn: { badge: "bg-warn-soft text-warn border-warn/30", bar: "bg-warn", text: "text-warn" },
  bad: { badge: "bg-bad-soft text-bad border-bad/30", bar: "bg-bad", text: "text-bad" },
};

type Described = {
  estimate: Estimate;
  summary: string;
  lines: string[];
  source: "ai" | "keywords";
  projectKey: ProjectKey;
};

type ZipState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "unserviceable"; zip: string }
  | { status: "error" }
  | { status: "ok"; zip: string; options: SizeOption[] };

const card = "bg-card border border-border rounded-xl p-5 sm:p-6";
const chip =
  "rounded-full border border-border bg-background px-3 py-1.5 text-sm text-foreground transition-colors hover:border-primary";

const SizeHelper = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const startProject = PROJECTS.find((p) => p.key === params.get("project"))?.key ?? "kitchen";

  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<Mode>("pick");

  // Pick a project
  const [projectKey, setProjectKey] = useState<ProjectKey>(startProject);
  const [args, setArgs] = useState<ProjectArgs>(() => defaultArgs(getProject(startProject)));

  // Describe it
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [describing, setDescribing] = useState(false);
  const [described, setDescribed] = useState<Described | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // List your items
  const [items, setItems] = useState<ListedItem[]>([]);
  const [itemText, setItemText] = useState("");
  const [sizingItems, setSizingItems] = useState(false);

  // Size
  const [adjust, setAdjust] = useState(1);
  const [compareYards, setCompareYards] = useState<number | null>(null);

  // Spot, restricted items, booking
  const [spotInfo, setSpotInfo] = useState<SpotInfo | null>(null);
  // Street address found on the satellite view, passed on so the booking form starts filled in.
  const [spotStreet, setSpotStreet] = useState("");
  const [flagged, setFlagged] = useState<string[]>([]);
  const [zipInput, setZipInput] = useState("");
  const [zipState, setZipState] = useState<ZipState>({ status: "idle" });

  const prices = useStartingPrices();
  const project = getProject(projectKey);

  const estimate: Estimate | null = useMemo(() => {
    if (mode === "pick") return project.calc(args);
    if (mode === "describe") return described?.estimate ?? null;
    return items.length ? itemsEstimate(items) : null;
  }, [mode, project, args, described, items]);

  const result = useMemo(
    () => (estimate ? assess(estimate, { adjust, compareYards }) : null),
    [estimate, adjust, compareYards],
  );

  const loadLabel =
    mode === "pick" ? project.name : mode === "describe" ? (described?.summary || "Described project") : "Listed items";
  const debrisKey: ProjectKey = mode === "pick" ? projectKey : mode === "describe" ? (described?.projectKey ?? "move") : "move";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  // A new load starts from the recommendation again.
  const resetSizing = () => {
    setAdjust(1);
    setCompareYards(null);
  };

  const chooseProject = (key: ProjectKey) => {
    setProjectKey(key);
    setArgs(defaultArgs(getProject(key)));
    resetSizing();
  };

  const setArg = (id: string, value: number) => {
    setArgs((a) => ({ ...a, [id]: value }));
    setCompareYards(null);
  };

  const runDescribe = async () => {
    const text = description.trim();
    if (text.length < 8 && !photo) {
      toast.error("Describe the project in a sentence or two, or add a photo.");
      return;
    }
    setDescribing(true);
    resetSizing();
    try {
      const ai = await fetchAiEstimate(text, photo);
      const guess = text.length >= 8 ? guessEstimate(text) : null;
      if (ai) {
        setDescribed({
          estimate: { volume: ai.cubicYards, tons: ai.tons, heavy: ai.heavy },
          summary: ai.summary,
          lines: ai.items,
          source: "ai",
          projectKey: ai.heavy ? "concrete" : (guess?.project.key ?? "move"),
        });
      } else if (guess) {
        setDescribed({
          estimate: guess.estimate,
          summary: guess.project.name,
          lines: [],
          source: "keywords",
          projectKey: guess.project.key,
        });
      } else {
        setDescribed(null);
        toast.error("Photo estimates aren't available right now. Describe the project in a sentence instead.");
      }
    } finally {
      setDescribing(false);
    }
  };

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPhoto(await shrinkPhoto(file));
    } catch {
      toast.error("We couldn't read that photo. Try a JPEG or PNG.");
    }
  };

  const addTypedItems = async () => {
    const text = itemText.trim();
    if (!text) return;
    setSizingItems(true);
    try {
      const local = parseItems(text);
      // Brands, models and things we don't know get a second opinion.
      const ai = local.unknownWords > 0 ? await fetchAiItems(text) : null;
      const incoming = ai ?? local.items;
      if (!incoming.length) {
        toast.error("We couldn't find any items in that. Try something like “couch, 2 mattresses”.");
        return;
      }
      setItems((list) => addItems(list, incoming));
      setItemText("");
      setCompareYards(null);
    } finally {
      setSizingItems(false);
    }
  };

  const addQuickItem = (id: string) => {
    const c = catalogItem(id);
    if (!c) return;
    setItems((list) => addItems(list, [makeItem(c.name, 1, c.dims, c.pounds, c.kind, "Typical size")]));
    setCompareYards(null);
  };

  const changeQuantity = (index: number, delta: number) => {
    setItems((list) =>
      list.flatMap((item, i) => {
        if (i !== index) return [item];
        const quantity = item.quantity + delta;
        return quantity < 1 ? [] : [{ ...item, quantity: Math.min(99, quantity) }];
      }),
    );
    setCompareYards(null);
  };

  const checkZip = async () => {
    if (!/^\d{5}$/.test(zipInput)) {
      toast.error("Please enter a valid 5-digit ZIP code.");
      return;
    }
    setZipState({ status: "loading" });
    try {
      if (!(await isServiceable(zipInput))) {
        setZipState({ status: "unserviceable", zip: zipInput });
        return;
      }
      setZipState({ status: "ok", zip: zipInput, options: await fetchSizeOptions(zipInput) });
    } catch {
      setZipState({ status: "error" });
    }
  };

  // Things the project or item list already tells us about are ticked for the customer.
  const autoFlags = useMemo(() => {
    if (mode === "items") return flagsForNames(items.map((i) => i.name));
    return debrisKey === "concrete" ? ["heavy"] : debrisKey === "yard" ? ["yard"] : [];
  }, [mode, items, debrisKey]);
  const flaggedItems = restrictedById([...autoFlags, ...flagged]);
  const flaggedLabels = flaggedItems.map((i) => (i.rule === "no" ? `${i.label} (not allowed)` : i.label));

  const book = (zip: string) => {
    if (!result) return;
    const projectType: ProjectType = debrisKey === "roof" ? "roofing" : "residential";
    const debris = DEBRIS_FOR[debrisKey];
    saveHelperHandoff({
      sizeYards: result.size.yd,
      projectType,
      placementNotes: spotInfo?.summary,
      streetPlacement: spotInfo?.spot === "street",
      address: spotStreet || undefined,
      flaggedItems: flaggedLabels,
      loadSummary: `${loadLabel}: about ${formatAmount(result.volume)} cubic yards, ${result.tons.toFixed(1)} tons${
        result.count > 1 ? ` (${result.name} recommended)` : ""
      }`,
      debris,
    });
    navigate(
      `/book?zip=${zip}&size=${result.size.yd}&debris=${encodeURIComponent(debris.join(","))}&project=${projectType}&from=helper`,
    );
  };

  const canGoNext = step === 0 ? !!result && result.volume > 0 : true;
  const style = result ? LEVEL_STYLE[result.level] : LEVEL_STYLE.ok;
  const totals = itemTotals(items);
  const sizedUpForBulk =
    !!result && !!estimate?.minYards && result.isRecommended && pickSize(result.volume, result.tons).size.yd < result.size.yd;
  const priced = zipState.status === "ok" && result ? zipState.options.find((o) => o.size_yards === result.size.yd) : undefined;

  const goodToKnow = result ? (
              <section className={card}>
                <h3 className="font-bold text-foreground mb-2">Good to know</h3>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="font-semibold text-foreground">A {result.size.yd} yard holds</dt>
                    <dd className="text-muted-foreground">
                      About {result.size.bags} large trash bags, or {result.size.pickupLoads} pickup truck loads.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">Heavy debris needs a smaller dumpster</dt>
                    <dd className="text-muted-foreground">
                      Concrete, dirt and brick weigh far more than household junk. Trucks have a road weight limit, so
                      those loads go in a 10 yard even when there is room left.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">When in doubt, size up</dt>
                    <dd className="text-muted-foreground">
                      Running out of room means a second dumpster. If you are between two sizes, the larger one is the
                      safer pick.
                    </dd>
                  </div>
                </dl>
              </section>
  ) : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-10 md:py-14 max-w-5xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">Find the right dumpster size</h1>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Tell us about the job, see the size drawn to scale, check it fits your spot, then book it.
          </p>
        </div>

        {/* STEPS */}
        <ol className="flex items-center justify-center gap-1 sm:gap-2 mb-8 text-sm">
          {STEPS.map((label, i) => {
            const reachable = i <= step || (i === step + 1 && canGoNext) || (!!result && i > 0);
            return (
              <li key={label} className="flex items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => setStep(i)}
                  aria-current={i === step ? "step" : undefined}
                  className={`flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 font-medium transition-colors ${
                    i === step
                      ? "bg-primary text-primary-foreground"
                      : i < step
                        ? "bg-secondary text-secondary-foreground"
                        : "text-muted-foreground"
                  } disabled:cursor-not-allowed`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                      i === step ? "bg-primary-foreground/20" : "bg-background border border-border"
                    }`}
                  >
                    {i < step ? <Check className="h-3 w-3" /> : i + 1}
                  </span>
                  <span className={i === step ? "" : "hidden sm:inline"}>{label}</span>
                </button>
                {i < STEPS.length - 1 && <span className="h-px w-3 sm:w-6 bg-border" aria-hidden="true" />}
              </li>
            );
          })}
        </ol>

        {/* 1. PROJECT */}
        {step === 0 && (
          <section className={card}>
            <h2 className="text-xl font-bold text-foreground mb-1">What are you working on?</h2>
            <p className="text-sm text-muted-foreground mb-5">Pick whichever way is easiest. You can change it later.</p>

            <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1 mb-6" role="tablist">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={mode === m.id}
                  onClick={() => {
                    setMode(m.id);
                    resetSizing();
                  }}
                  className={`rounded-md px-2 py-2 text-sm font-semibold transition-colors ${
                    mode === m.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {mode === "pick" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {PROJECTS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      aria-pressed={projectKey === p.key}
                      onClick={() => chooseProject(p.key)}
                      className={`rounded-lg border px-3 py-3 text-sm font-semibold text-left transition-colors ${
                        projectKey === p.key
                          ? "border-primary bg-secondary text-secondary-foreground"
                          : "border-border bg-background text-foreground hover:border-primary"
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  {project.fields.map((field) =>
                    field.type === "choice" ? (
                      <div key={field.id}>
                        <p className="text-xs uppercase tracking-wide font-medium text-foreground mb-2">{field.label}</p>
                        <div className="flex flex-wrap gap-2">
                          {field.options.map((option, i) => (
                            <button
                              key={option}
                              type="button"
                              aria-pressed={args[field.id] === i}
                              onClick={() => setArg(field.id, i)}
                              className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                                args[field.id] === i
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background text-foreground hover:border-primary"
                              }`}
                            >
                              {option}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div key={field.id}>
                        <Label htmlFor={`f-${field.id}`} className="text-xs uppercase tracking-wide">
                          {field.label}
                        </Label>
                        <div className="mt-2 flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`Less: ${field.label}`}
                            onClick={() => setArg(field.id, Math.max(1, (args[field.id] || 0) - stepFor(field)))}
                          >
                            <Minus />
                          </Button>
                          <Input
                            id={`f-${field.id}`}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={args[field.id] ?? ""}
                            onChange={(e) => setArg(field.id, Math.max(0, Number(e.target.value) || 0))}
                            className="bg-background text-center max-w-[140px]"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`More: ${field.label}`}
                            onClick={() => setArg(field.id, (args[field.id] || 0) + stepFor(field))}
                          >
                            <Plus />
                          </Button>
                        </div>
                        {field.hint && <p className="text-xs text-muted-foreground mt-1.5">{field.hint}</p>}
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}

            {mode === "describe" && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="describe" className="text-xs uppercase tracking-wide">
                    Describe the job in your own words
                  </Label>
                  <Textarea
                    id="describe"
                    rows={3}
                    maxLength={MAX_DESCRIPTION_CHARS}
                    placeholder="e.g. Tearing out a 12 x 14 kitchen: cabinets, counters, drywall and a tile floor"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-1 bg-background"
                  />
                  <p className="text-xs text-muted-foreground mt-1 text-right">
                    {description.length} / {MAX_DESCRIPTION_CHARS}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_DESCRIPTIONS.map((example) => (
                    <button key={example} type="button" className={chip} onClick={() => setDescription(example)}>
                      {example}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      void pickPhoto(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  {photo ? (
                    <div className="flex items-center gap-3">
                      <img src={photo} alt="Your debris" className="h-16 w-16 rounded-lg border border-border object-cover" />
                      <Button type="button" variant="ghost" size="sm" onClick={() => setPhoto(null)}>
                        Remove photo
                      </Button>
                    </div>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                      <Camera /> Add a photo (optional)
                    </Button>
                  )}
                  <Button type="button" onClick={runDescribe} disabled={describing}>
                    {describing ? <Loader2 className="animate-spin" /> : <Sparkles />}
                    Estimate it
                  </Button>
                </div>

                {described && (
                  <div className="rounded-lg border border-border bg-secondary p-4" aria-live="polite">
                    <p className="font-semibold text-secondary-foreground">{described.summary}</p>
                    {described.lines.length > 0 && (
                      <ul className="mt-2 list-disc pl-5 text-sm text-foreground space-y-0.5">
                        {described.lines.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    )}
                    <p className="text-sm text-foreground mt-2">
                      About {formatAmount(described.estimate.volume)} cubic yards and{" "}
                      {described.estimate.tons.toFixed(1)} tons.
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {described.source === "ai"
                        ? "Estimated by AI from your description. Treat it as a starting point."
                        : "Quick estimate from the words you used. Adjust it on the next step."}
                    </p>
                  </div>
                )}
              </div>
            )}

            {mode === "items" && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs uppercase tracking-wide font-medium text-foreground mb-2">Tap to add</p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_ITEMS.map((id) => {
                      const c = catalogItem(id);
                      return c ? (
                        <button key={id} type="button" className={chip} onClick={() => addQuickItem(id)}>
                          + {c.name}
                        </button>
                      ) : null;
                    })}
                  </div>
                </div>

                <form
                  className="flex flex-col sm:flex-row gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void addTypedItems();
                  }}
                >
                  <div className="flex-1">
                    <Label htmlFor="item-text" className="sr-only">
                      Type your items
                    </Label>
                    <Input
                      id="item-text"
                      maxLength={MAX_ITEM_TEXT_CHARS}
                      placeholder="Or type them: 3 lawn chairs, a couch, 70 inch TV"
                      value={itemText}
                      onChange={(e) => setItemText(e.target.value)}
                      className="bg-background"
                    />
                  </div>
                  <Button type="submit" disabled={sizingItems || !itemText.trim()}>
                    {sizingItems ? <Loader2 className="animate-spin" /> : <Plus />} Add
                  </Button>
                </form>

                {items.length > 0 ? (
                  <div>
                    <ul className="divide-y divide-border rounded-lg border border-border bg-background">
                      {items.map((item, i) => (
                        <li key={`${item.name}-${i}`} className="flex items-center gap-3 px-3 py-2.5">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-foreground truncate">{item.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.dims.join(" × ")} in · {item.pounds} lb each · {item.source}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label={`One less ${item.name}`} onClick={() => changeQuantity(i, -1)}>
                              {item.quantity === 1 ? <Trash2 /> : <Minus />}
                            </Button>
                            <span className="w-7 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                            <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label={`One more ${item.name}`} onClick={() => changeQuantity(i, 1)}>
                              <Plus />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm text-muted-foreground mt-2">
                      {totals.pieces} {totals.pieces === 1 ? "piece" : "pieces"}, about {Math.round(totals.cubicFeet)} cubic feet and{" "}
                      {Math.round(totals.pounds).toLocaleString()} lb.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nothing listed yet. Add a few things to see your size.</p>
                )}

                {items.length > 0 && result && result.count === 1 && (
                  <DumpsterScene3D
                    yards={result.size.yd}
                    fill={result.fill}
                    level={result.level}
                    items={items}
                    className="border border-border"
                  />
                )}
              </div>
            )}

            {result && result.volume > 0 && (
              <p className="mt-6 rounded-lg bg-muted px-4 py-3 text-sm text-foreground" aria-live="polite">
                That's about <strong>{formatAmount(result.volume)} cubic yards</strong>. Looks like{" "}
                <strong>{result.recommended.count > 1 ? `${result.recommended.count} × ` : "a "}
                {result.recommended.size.yd} yard</strong>.
              </p>
            )}
          </section>
        )}

        {/* 2. SIZE */}
        {step === 1 && result && (
          <div className="grid lg:grid-cols-5 gap-6 items-start">
            <div className="lg:col-span-3 space-y-6">
            <section className={card}>
              <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${style.badge}`}>
                {result.badge}
              </span>
              <h2 className="text-2xl font-bold text-foreground mt-3">{result.headline}</h2>
              <p className="text-muted-foreground">{result.reason}</p>

              <div className="mt-4 rounded-lg border border-border bg-background p-3">
                <DumpsterScene3D
                  yards={result.size.yd}
                  fill={result.fill}
                  level={result.level}
                  projectKey={debrisKey}
                  items={mode === "items" && result.count === 1 ? items : undefined}
                />
                {result.count > 1 && (
                  <p className="text-center text-sm font-semibold text-foreground">× {result.count} dumpsters</p>
                )}
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">How full</span>
                  <span className={`font-semibold ${style.text}`}>{Math.round(result.fill * 100)}%</span>
                </div>
                <div className="h-3 rounded-full bg-muted overflow-hidden" role="presentation">
                  <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${Math.min(100, result.fill * 100)}%` }} />
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg bg-muted p-3">
                  <dt className="text-xs text-muted-foreground">Your debris</dt>
                  <dd className="font-bold text-foreground">{formatAmount(result.volume)} cu yd</dd>
                </div>
                <div className="rounded-lg bg-muted p-3">
                  <dt className="text-xs text-muted-foreground">Weight</dt>
                  <dd className="font-bold text-foreground">{result.tons.toFixed(1)} tons</dd>
                </div>
                <div className="rounded-lg bg-muted p-3">
                  <dt className="text-xs text-muted-foreground">{result.fill > 1 ? "Over by" : "Room left"}</dt>
                  <dd className={`font-bold ${result.fill > 1 ? "text-bad" : "text-foreground"}`}>
                    {formatAmount(Math.abs(result.capacity - result.volume))} cu yd
                  </dd>
                </div>
              </dl>

              {result.note && (
                <p className="mt-4 flex gap-2 rounded-lg border border-warn/30 bg-warn-soft p-3 text-sm text-foreground">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-warn" />
                  {result.note}
                </p>
              )}
              {sizedUpForBulk && (
                <p className="mt-4 flex gap-2 rounded-lg border border-border bg-secondary p-3 text-sm text-foreground">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                  By volume a smaller dumpster would do, but your biggest pieces would stick out the top, so we sized up.
                </p>
              )}

              <div className="mt-6">
                <div className="flex justify-between text-sm mb-2">
                  <Label htmlFor="adjust">Have more or less than this?</Label>
                  <span className="font-semibold text-foreground">{Math.round(adjust * 100)}%</span>
                </div>
                <Slider
                  id="adjust"
                  min={50}
                  max={200}
                  step={5}
                  value={[Math.round(adjust * 100)]}
                  onValueChange={([v]) => {
                    setAdjust(v / 100);
                    setCompareYards(null);
                  }}
                  aria-label="Adjust the amount of debris"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>Half as much</span>
                  <span>Twice as much</span>
                </div>
              </div>
            </section>
            {goodToKnow}
            </div>

            <aside className="lg:col-span-2 space-y-6">
              <section className={card}>
                <h3 className="font-bold text-foreground mb-1">Compare sizes</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  {result.canCompare
                    ? "Tap a size to see how your load sits in it."
                    : "Heavy or very large loads have one right answer, so there is nothing to compare."}
                </p>
                <div className="space-y-2">
                  {HELPER_SIZES.map((s) => {
                    const active = result.size.yd === s.yd;
                    const recommended = result.recommended.size.yd === s.yd;
                    const from = prices.data?.[s.yd];
                    return (
                      <button
                        key={s.yd}
                        type="button"
                        disabled={!result.canCompare}
                        aria-pressed={active}
                        onClick={() => setCompareYards(recommended ? null : s.yd)}
                        className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed ${
                          active ? "border-primary bg-secondary" : "border-border bg-background hover:border-primary disabled:opacity-60"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {s.yd} yard
                            {recommended && (
                              <span className="ml-2 rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-bold text-ok">Our pick</span>
                            )}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {from ? `From ${formatCurrency(from)}` : prices.isLoading ? "…" : "Ask for a quote"}
                          </span>
                        </span>
                        <span className="block text-xs text-muted-foreground mt-0.5">
                          {formatDims(s)} · about {s.pickupLoads} pickup loads
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  “From” is our lowest current price for that size. Your exact price depends on your ZIP and shows before you book.
                </p>
              </section>

            </aside>
          </div>
        )}

        {/* 3. SPOT */}
        {step === 2 && result && (
          <PlacementTool
            title="Where will it go?"
            onAddressFound={(found) => {
              setSpotStreet(found.street);
              // Saves typing the ZIP again at the price step.
              if (found.zip) setZipInput((z) => z || found.zip);
            }}
            sizeYards={result.size.yd}
            availableSizes={result.canCompare ? HELPER_SIZES.map((s) => s.yd) : [result.size.yd]}
            onChange={(info) => {
              setSpotInfo(info);
              if (result.canCompare && info.sizeYards !== result.size.yd) {
                setCompareYards(info.sizeYards === result.recommended.size.yd ? null : info.sizeYards);
              }
            }}
          />
        )}

        {/* 4. ITEMS */}
        {step === 3 && (
          <section className={card}>
            <h2 className="text-xl font-bold text-foreground mb-1">Anything on this list?</h2>
            <p className="text-sm text-muted-foreground mb-5">
              Some things can't go in a dumpster, and some need a word with us first. Tap any you have.
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              {RESTRICTED_ITEMS.map((item) => {
                const auto = autoFlags.includes(item.id);
                const on = auto || flagged.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    aria-disabled={auto}
                    onClick={() => {
                      if (!auto) setFlagged((f) => (on ? f.filter((id) => id !== item.id) : [...f, item.id]));
                    }}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-3 text-left text-sm font-medium transition-colors ${
                      on ? "border-primary bg-secondary text-secondary-foreground" : "border-border bg-background text-foreground hover:border-primary"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"
                      }`}
                    >
                      {on && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className="flex-1">{item.label}</span>
                    {auto && <span className="text-xs font-normal text-muted-foreground">from your {mode === "items" ? "list" : "project"}</span>}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 space-y-2" aria-live="polite">
              {flaggedItems.length === 0 ? (
                <p className="flex gap-2 rounded-lg border border-ok/30 bg-ok-soft p-3 text-sm text-foreground">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-ok" />
                  Nothing flagged. Ordinary household and construction debris is normally accepted.
                </p>
              ) : (
                flaggedItems.map((item) => (
                  <p
                    key={item.id}
                    className={`flex gap-2 rounded-lg border p-3 text-sm text-foreground ${
                      item.rule === "no" ? "border-bad/30 bg-bad-soft" : "border-warn/30 bg-warn-soft"
                    }`}
                  >
                    {item.rule === "no" ? (
                      <XCircle className="h-4 w-4 mt-0.5 shrink-0 text-bad" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-warn" />
                    )}
                    <span>
                      <strong>{item.rule === "no" ? "Can't go in: " : "Ask us first: "}</strong>
                      {item.note}
                    </span>
                  </p>
                ))
              )}
            </div>
          </section>
        )}

        {/* 5. BOOK */}
        {step === 4 && result && (
          <div className="grid lg:grid-cols-2 gap-6">
            <section className={card}>
              <h2 className="text-xl font-bold text-foreground mb-4">Your plan</h2>
              <DumpsterDiagram yards={result.size.yd} fill={result.fill} level={result.level} />
              <dl className="mt-4 divide-y divide-border text-sm">
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Dumpster</dt>
                  <dd className="font-semibold text-foreground text-right">
                    {result.name} ({formatDims(result.size)})
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Your load</dt>
                  <dd className="text-foreground text-right">
                    {loadLabel}: about {formatAmount(result.volume)} cu yd, {result.tons.toFixed(1)} tons
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground shrink-0">Spot</dt>
                  <dd className="text-foreground text-right">{spotInfo?.summary ?? "Not chosen yet"}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground shrink-0">Flagged items</dt>
                  <dd className="text-foreground text-right">
                    {flaggedLabels.length ? flaggedLabels.join(", ") : "Nothing flagged"}
                  </dd>
                </div>
              </dl>
              {result.count > 1 && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Online booking is for one dumpster at a time. Book the first here and we'll arrange the rest with you.
                </p>
              )}
            </section>

            <section className={card}>
              <h2 className="text-xl font-bold text-foreground mb-1">Check your price</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Prices depend on where it's delivered. Enter the ZIP to see yours.
              </p>
              <form
                className="flex items-end gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void checkZip();
                }}
              >
                <div className="flex-1">
                  <Label htmlFor="helper-zip" className="text-xs uppercase tracking-wide">
                    Delivery ZIP code
                  </Label>
                  <Input
                    id="helper-zip"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="00000"
                    value={zipInput}
                    onChange={(e) => setZipInput(e.target.value.replace(/\D/g, "").slice(0, 5))}
                    className="mt-1 bg-background"
                  />
                </div>
                <Button type="submit" variant="outline" disabled={zipState.status === "loading"}>
                  {zipState.status === "loading" ? <Loader2 className="animate-spin" /> : "Check price"}
                </Button>
              </form>

              <div className="mt-5" aria-live="polite">
                {zipState.status === "unserviceable" && (
                  <p className="flex gap-2 rounded-lg border border-border bg-background p-4 text-sm text-muted-foreground">
                    <XCircle className="h-5 w-5 shrink-0 text-destructive" />
                    <span>
                      We don't service <strong>{zipState.zip}</strong> yet. Email{" "}
                      <a href={`mailto:${business.mailto}`} className="text-primary font-medium hover:underline">
                        {business.email}
                      </a>{" "}
                      and we'll do our best to help.
                    </span>
                  </p>
                )}
                {zipState.status === "error" && (
                  <p className="text-sm text-destructive">We couldn't load pricing. Please try again.</p>
                )}
                {zipState.status === "ok" &&
                  (priced ? (
                    <div className="rounded-lg border border-ok/30 bg-ok-soft p-4">
                      <p className="text-sm text-foreground">
                        {result.size.yd} yard dumpster delivered to {zipState.zip}
                      </p>
                      <p className="text-3xl font-bold text-foreground mt-1">{formatCurrency(priced.base_price)}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {[
                          priced.rental_period_days ? `${priced.rental_period_days}-day rental` : null,
                          priced.tonnage_included != null ? `${priced.tonnage_included} tons included` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <Button variant="cta" size="lg" className="w-full mt-4" onClick={() => book(zipState.zip)}>
                        Book this dumpster <ArrowRight />
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-border bg-background p-4 text-sm text-foreground">
                      <p>
                        We don't have online pricing for a {result.size.yd} yard in {zipState.zip}. Email{" "}
                        <a href={`mailto:${business.mailto}`} className="text-primary font-medium hover:underline">
                          {business.email}
                        </a>{" "}
                        for a quote.
                      </p>
                      {zipState.options.length > 0 && (
                        <p className="mt-2 text-muted-foreground">
                          Sizes you can book online there:{" "}
                          {zipState.options.map((o) => `${o.size_yards} yard (${formatCurrency(o.base_price)})`).join(", ")}.
                        </p>
                      )}
                    </div>
                  ))}
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                You'll review the full order, with tax, before anything is placed.
              </p>
            </section>
          </div>
        )}

        {/* NAV */}
        <div className="mt-8 flex items-center justify-between gap-3">
          {step > 0 ? (
            <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>
              <ArrowLeft /> Back
            </Button>
          ) : (
            <Link to="/dumpster-sizes" className="text-sm text-primary hover:underline">
              Browse all sizes
            </Link>
          )}
          {step < STEPS.length - 1 && (
            <Button type="button" variant="cta" size="lg" disabled={!canGoNext} onClick={() => setStep(step + 1)}>
              {step === 0 ? "See my size" : `Next: ${STEPS[step + 1]}`} <ArrowRight />
            </Button>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SizeHelper;

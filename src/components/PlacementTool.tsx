import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, MapPin, RotateCcw, RotateCw } from "lucide-react";
import DrivewayFitChecker, { type SpotInfo } from "@/components/DrivewayFitChecker";
import PlacementMap from "@/components/PlacementMap";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  DEFAULT_FACTORS,
  DUMPSTER_SIZES,
  OVERHEAD_CLEARANCE_TEXT,
  PERMIT_AREAS,
  SITE_FLAGS,
  SLOPE_LABELS,
  SPOT_LABELS,
  SURFACE_LABELS,
  TRUCK_APPROACH_FT,
  siteAdvice,
  type FitResult,
  type PermitArea,
  type SiteFactors,
  type Slope,
  type SpotType,
  type Surface,
} from "@/lib/driveway-fit";
import { findAddress, hasMapsKey, mapsRefused, onMapsRefused, type FoundAddress } from "@/lib/google-maps";
import { compassAxis, mapPlacementSummary, normalizeHeading, type MapPlacement } from "@/lib/map-placement";

export type { SpotInfo };

type Props = {
  /** Size to draw. When it changes (e.g. the customer picks a size), the tool follows. */
  sizeYards?: number | null;
  /** Limit the size buttons to sizes actually offered. Defaults to all sizes. */
  availableSizes?: number[];
  /**
   * The delivery address, when the page already asks for it. The property is
   * looked up each time this changes. Leave it out and the tool asks for the
   * address itself.
   */
  address?: string;
  /** If set, shows a button that hands the placement note back (e.g. into order notes). */
  onApply?: (summary: string, info: SpotInfo) => void;
  /** Called whenever the size, the spot or the saved placement changes. */
  onChange?: (info: SpotInfo) => void;
  /** Called when the address the customer typed has been found. */
  onAddressFound?: (found: FoundAddress) => void;
  title?: string;
  className?: string;
};

type Lookup =
  | { state: "idle" }
  | { state: "looking" }
  | { state: "found"; found: FoundAddress }
  | { state: "not-found" }
  | { state: "failed" };

const SPOTS: SpotType[] = ["driveway", "street", "yard"];

/** The satellite view cannot measure the driveway, so advice that depends on spare room stays general. */
const ROOMY: FitResult = {
  status: "fits",
  headline: "",
  good: [],
  warnings: [],
  spareLength: Number.POSITIVE_INFINITY,
  spareWidth: Number.POSITIVE_INFINITY,
};

const selectClass =
  "mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring";

const chip = (on: boolean) =>
  `rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
    on
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border bg-background text-foreground hover:border-primary"
  }`;

/**
 * Where should the dumpster go? With a map key the customer sees an aerial
 * photo of their own address and drags a to-scale dumpster onto it. Without
 * one, or if the map cannot load, they get the measured driveway checker.
 */
const PlacementTool = ({
  sizeYards,
  availableSizes,
  address,
  onApply,
  onChange,
  onAddressFound,
  title = "Mark the spot on your property",
  className = "",
}: Props) => {
  const [useMap, setUseMap] = useState(hasMapsKey && !mapsRefused());
  const [mapBroken, setMapBroken] = useState(false);
  const sizes = availableSizes?.length ? availableSizes : DUMPSTER_SIZES;
  const [size, setSize] = useState(sizeYards && sizes.includes(sizeYards) ? sizeYards : sizes.includes(20) ? 20 : sizes[0]);
  const [typed, setTyped] = useState("");
  const [asked, setAsked] = useState("");
  const [lookup, setLookup] = useState<Lookup>({ state: "idle" });
  const [placement, setPlacement] = useState<MapPlacement | null>(null);
  const [factors, setFactors] = useState<SiteFactors>(DEFAULT_FACTORS);
  const [saved, setSaved] = useState(false);
  const measured = useRef<SpotInfo | null>(null);

  const ownsAddress = address === undefined;
  const wanted = (ownsAddress ? asked : address).trim();

  useEffect(() => {
    if (sizeYards && sizes.includes(sizeYards)) setSize(sizeYards);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sizeYards]);

  // Google turned the key down: quietly go back to the measured checker.
  useEffect(
    () =>
      onMapsRefused(() => {
        setMapBroken(true);
        setUseMap(false);
      }),
    [],
  );

  const onAddressFoundRef = useRef(onAddressFound);
  onAddressFoundRef.current = onAddressFound;
  useEffect(() => {
    if (!useMap) return;
    if (wanted.length < 6) {
      setLookup({ state: "idle" });
      return;
    }
    let stale = false;
    setLookup({ state: "looking" });
    findAddress(wanted)
      .then((found) => {
        if (stale) return;
        if (!found) {
          setLookup({ state: "not-found" });
          return;
        }
        setLookup({ state: "found", found });
        setPlacement({ ...found.location, heading: 0 });
        setSaved(false);
        onAddressFoundRef.current?.(found);
      })
      .catch(() => {
        if (!stale) setLookup({ state: "failed" });
      });
    return () => {
      stale = true;
    };
  }, [wanted, useMap]);

  const marked = lookup.state === "found" && saved ? placement : null;
  const summary = useMemo(
    () => mapPlacementSummary(size, marked, factors, window.location.origin),
    [size, marked, factors],
  );
  const info: SpotInfo = useMemo(
    () => ({ sizeYards: size, spot: factors.spot, summary, status: "fits" }),
    [size, factors.spot, summary],
  );

  // Report changes upward without making the parent's callback a dependency.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    if (useMap) onChangeRef.current?.(info);
  }, [info, useMap]);

  const set = <K extends keyof SiteFactors>(key: K, value: SiteFactors[K]) => {
    setFactors((f) => ({ ...f, [key]: value }));
    setSaved(false);
  };
  const turnTo = (heading: number) => {
    setPlacement((p) => (p ? { ...p, heading: normalizeHeading(heading) } : p));
    setSaved(false);
  };

  if (!useMap) {
    return (
      <div>
        <DrivewayFitChecker
          className={className}
          sizeYards={sizeYards}
          availableSizes={availableSizes}
          onApply={
            onApply
              ? (text) =>
                  onApply(text, measured.current ?? { sizeYards: size, spot: "driveway", summary: text, status: "fits" })
              : undefined
          }
          onChange={(next) => {
            measured.current = next;
            onChange?.(next);
          }}
          title={title === "Mark the spot on your property" ? undefined : title}
        />
        {hasMapsKey && !mapBroken && (
          <p className="mt-2 text-sm text-muted-foreground">
            Rather see it on an aerial photo of your property?{" "}
            <button type="button" className="font-semibold text-primary hover:underline" onClick={() => setUseMap(true)}>
              Use the satellite view
            </button>
          </p>
        )}
      </div>
    );
  }

  const tips = siteAdvice(factors, ROOMY);
  const found = lookup.state === "found" ? lookup.found : null;
  const reportsBack = Boolean(onApply || onChange);

  return (
    <div className={`bg-card border border-border rounded-xl p-5 sm:p-6 ${className}`}>
      <div className="flex items-center gap-2 mb-1">
        <MapPin className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-5">
        We pull up an aerial photo of your address. Drag the orange box to where you want the dumpster.
        It is drawn to scale, so you can see what fits.
      </p>

      {ownsAddress && (
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Label htmlFor="placement-address" className="text-xs uppercase tracking-wide">
              Delivery address
            </Label>
            <Input
              id="placement-address"
              className="mt-1 bg-background"
              placeholder="Street address, city and ZIP"
              autoComplete="street-address"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                setAsked(typed);
              }}
            />
          </div>
          <Button type="button" className="font-semibold" disabled={typed.trim().length < 6} onClick={() => setAsked(typed)}>
            Show my property
          </Button>
        </div>
      )}

      {lookup.state === "idle" && (
        <p className="rounded-lg border border-dashed border-border bg-background p-4 text-sm text-muted-foreground">
          {ownsAddress
            ? "Type your delivery address to see your property from above."
            : "Type your delivery address above and your property shows up here."}
        </p>
      )}
      {lookup.state === "looking" && (
        <p className="rounded-lg border border-border bg-background p-4 text-sm text-muted-foreground" aria-live="polite">
          Finding your property…
        </p>
      )}
      {(lookup.state === "not-found" || lookup.state === "failed") && (
        <div className="rounded-lg border border-warn/40 bg-warn-soft p-4 text-sm text-foreground" role="alert">
          <p className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warn" />
            {lookup.state === "not-found"
              ? "We couldn't find that address."
              : "The aerial photo isn't available right now."}
          </p>
          <p className="mt-1">
            {lookup.state === "not-found" ? "Check the street and ZIP, or " : "You can "}
            <button type="button" className="font-semibold text-primary hover:underline" onClick={() => setUseMap(false)}>
              type in your driveway's measurements instead
            </button>
            .
          </p>
        </div>
      )}

      {found && placement && (
        <div className="space-y-5">
          <div className="min-w-0 space-y-3">
            {!found.exact && (
              <p className="flex gap-2 rounded-lg border border-warn/40 bg-warn-soft p-3 text-sm text-foreground">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-warn" />
                We found the area but not the exact building. Move the map to your property, then drag the box onto it.
              </p>
            )}
            <PlacementMap
              className="h-[340px] sm:h-[460px]"
              placement={placement}
              sizeYards={size}
              onMove={(to) => {
                setPlacement((p) => (p ? { ...p, ...to } : p));
                setSaved(false);
              }}
              onError={() => setLookup({ state: "failed" })}
            />
            <p className="text-xs text-muted-foreground">{found.label}</p>

            <div className="rounded-lg border border-border bg-background p-3">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="placement-turn" className="text-xs uppercase tracking-wide">
                  Turn the dumpster
                </Label>
                <span className="text-xs text-muted-foreground">Long side runs {compassAxis(placement.heading)}</span>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  aria-label="Turn left"
                  onClick={() => turnTo(placement.heading - 5)}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Slider
                  id="placement-turn"
                  aria-label="Turn the dumpster"
                  min={0}
                  max={175}
                  step={5}
                  value={[placement.heading]}
                  onValueChange={([v]) => turnTo(v)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  aria-label="Turn right"
                  onClick={() => turnTo(placement.heading + 5)}
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => turnTo(placement.heading + 90)}>
                  Quarter turn
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPlacement({ ...found.location, heading: 0 });
                    setSaved(false);
                  }}
                >
                  Start over
                </Button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Aerial photos can be a year or more old, so a new shed, fence or tree may not show. The truck needs
              about {TRUCK_APPROACH_FT} ft of straight run to the spot and {OVERHEAD_CLEARANCE_TEXT} of open sky above it.
            </p>
          </div>

          <div className="min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
            {sizes.length > 1 && (
              <div>
                <p className="text-xs uppercase tracking-wide font-medium text-foreground mb-2">Dumpster size</p>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={size === s}
                      className={chip(size === s)}
                      onClick={() => {
                        setSize(s);
                        setSaved(false);
                      }}
                    >
                      {s} yd
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs uppercase tracking-wide font-medium text-foreground mb-2">What is it sitting on?</p>
              <div className="grid grid-cols-3 gap-2">
                {SPOTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={factors.spot === s}
                    className={`${chip(factors.spot === s)} !px-1.5`}
                    onClick={() => set("spot", s)}
                  >
                    {SPOT_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:col-span-2">
              {factors.spot === "driveway" && (
                <div>
                  <Label htmlFor="placement-surface" className="text-xs uppercase tracking-wide">Surface</Label>
                  <select
                    id="placement-surface"
                    className={selectClass}
                    value={factors.surface}
                    onChange={(e) => set("surface", e.target.value as Surface)}
                  >
                    {Object.entries(SURFACE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
              )}
              {factors.spot === "street" && (
                <div>
                  <Label htmlFor="placement-permit" className="text-xs uppercase tracking-wide">Where is the street?</Label>
                  <select
                    id="placement-permit"
                    className={selectClass}
                    value={factors.permitArea}
                    onChange={(e) => set("permitArea", e.target.value as PermitArea | "")}
                  >
                    <option value="">Choose one</option>
                    {Object.entries(PERMIT_AREAS).map(([value, area]) => (
                      <option key={value} value={value}>{area.label}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <Label htmlFor="placement-slope" className="text-xs uppercase tracking-wide">Slope</Label>
                <select
                  id="placement-slope"
                  className={selectClass}
                  value={factors.slope}
                  onChange={(e) => set("slope", e.target.value as Slope)}
                >
                  {Object.entries(SLOPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs uppercase tracking-wide font-medium text-foreground mb-2.5">Anything else about the spot?</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {SITE_FLAGS.map(([key, label]) => (
                  <label key={key} className="flex items-start gap-2 cursor-pointer text-sm text-foreground">
                    <Checkbox className="mt-0.5" checked={factors[key]} onCheckedChange={(c) => set(key, c === true)} />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-border bg-background p-4 sm:col-span-2">
              <p className="font-semibold text-sm text-foreground mb-2">Tips for your spot</p>
              <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
                {tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>

            {reportsBack && (
              <Button
                type="button"
                variant={saved ? "outline" : "cta"}
                className="w-full font-semibold sm:col-span-2"
                onClick={() => {
                  setSaved(true);
                  onApply?.(mapPlacementSummary(size, placement, factors, window.location.origin), {
                    sizeYards: size,
                    spot: factors.spot,
                    summary: mapPlacementSummary(size, placement, factors, window.location.origin),
                    status: "fits",
                  });
                }}
              >
                {saved ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Spot saved for the driver
                  </>
                ) : (
                  "Use this spot"
                )}
              </Button>
            )}
            <p className="text-xs text-muted-foreground sm:col-span-2">
              The box is the dumpster's real footprint. The driver makes the final call on placement.
            </p>
          </div>
        </div>
      )}

      <p className="mt-4 text-sm text-muted-foreground">
        Rather type in measurements?{" "}
        <button type="button" className="font-semibold text-primary hover:underline" onClick={() => setUseMap(false)}>
          Use the driveway checker
        </button>
      </p>
    </div>
  );
};

export default PlacementTool;

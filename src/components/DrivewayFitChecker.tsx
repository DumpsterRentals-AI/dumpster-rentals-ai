import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Ruler, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CAR_FT,
  DEFAULT_FACTORS,
  DOOR_SWING_FT,
  DUMPSTER_SIZES,
  PERMIT_AREAS,
  SITE_FLAGS,
  SLOPE_LABELS,
  SPOT_LABELS,
  SURFACE_LABELS,
  TRUCK_APPROACH_FT,
  TRUCK_WIDTH_FT,
  checkFit,
  getDims,
  largestComfortableSize,
  placementSummary,
  siteAdvice,
  type DepthPosition,
  type FitStatus,
  type PermitArea,
  type SidePosition,
  type SiteFactors,
  type Slope,
  type SpotType,
  type Surface,
} from "@/lib/driveway-fit";

/** What the checker reports back as the customer changes things. */
export type SpotInfo = {
  sizeYards: number;
  spot: SpotType;
  /** Plain-text placement summary, ready for the order notes. */
  summary: string;
  /** Only meaningful for a driveway. */
  status: FitStatus;
};

type Props = {
  /** Size to show. When it changes (e.g. the customer picks a size), the checker follows. */
  sizeYards?: number | null;
  /** Limit the size buttons to sizes actually offered. Defaults to all sizes. */
  availableSizes?: number[];
  /** If set, shows a button that hands a plain-text summary back (e.g. into order notes). */
  onApply?: (summary: string) => void;
  /** Called whenever the size, spot or measurements change. */
  onChange?: (info: SpotInfo) => void;
  title?: string;
  className?: string;
};

const PRESETS = [
  { label: "1-car, short", length: 20, width: 10 },
  { label: "1-car, long", length: 40, width: 12 },
  { label: "2-car", length: 25, width: 20 },
  { label: "2-car, long", length: 50, width: 20 },
];

const STATUS_STYLE: Record<FitStatus, { fill: string; stroke: string; ink: string; box: string; text: string }> = {
  fits: { fill: "fill-ok", stroke: "stroke-ok", ink: "fill-ok", box: "border-ok/40 bg-ok-soft", text: "text-ok" },
  tight: { fill: "fill-warn", stroke: "stroke-warn", ink: "fill-warn", box: "border-warn/40 bg-warn-soft", text: "text-warn" },
  "no-fit": { fill: "fill-bad", stroke: "stroke-bad", ink: "fill-bad", box: "border-bad/40 bg-bad-soft", text: "text-bad" },
};

const SPOTS: SpotType[] = ["driveway", "street", "yard"];

const selectClass =
  "mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function Diagram({
  length,
  width,
  sizeYards,
  status,
  side,
  depth,
}: {
  length: number;
  width: number;
  sizeYards: number;
  status: FitStatus;
  side: SidePosition;
  depth: DepthPosition;
}) {
  const d = getDims(sizeYards);
  const style = STATUS_STYLE[status];

  // Everything is drawn in feet; the viewBox does the scaling, so the picture is to scale.
  const lawn = 9;
  const house = 7;
  const street = 11;
  const overflow = Math.max(0, d.length - length);
  const totalW = Math.max(width, d.width) + lawn * 2;
  const totalH = house + length + street + overflow;
  const fs = clamp(Math.max(totalW, totalH) / 34, 1, 2.2);

  const x0 = (totalW - width) / 2; // driveway left edge
  const y0 = house; // driveway top edge (at the house)

  const spareW = width - d.width;
  const spareL = length - d.length;
  const edge = Math.min(0.75, Math.max(0, spareW / 2));
  const dx =
    spareW <= 0
      ? x0 + spareW / 2
      : side === "left"
        ? x0 + edge
        : side === "right"
          ? x0 + spareW - edge
          : x0 + spareW / 2;
  const doorGap = clamp(spareL, 0, DOOR_SWING_FT);
  const dy =
    spareL <= 0
      ? y0
      : depth === "house"
        ? y0 + doorGap
        : depth === "street"
          ? y0 + Math.max(doorGap, spareL - 1.5)
          : y0 + Math.max(doorGap, spareL / 2);
  const doorH = Math.min(DOOR_SWING_FT, dy - y0);

  const streetY = y0 + length + overflow;
  const carX = clamp(x0 + width + 2, 1, totalW - CAR_FT.length - 1);

  return (
    <svg
      viewBox={`0 0 ${totalW} ${totalH}`}
      className="w-full max-h-[520px] rounded-lg border border-border"
      role="img"
      aria-label={`Top-down scale drawing: ${sizeYards}-yard dumpster, ${d.length} by ${d.width} feet, on a driveway ${length} feet long and ${width} feet wide.`}
    >
      {/* lawn */}
      <rect x={0} y={0} width={totalW} height={totalH} fill="#eaf4e4" />
      {/* street */}
      <rect x={0} y={streetY} width={totalW} height={street} fill="#d5d9de" />
      <line
        x1={0}
        x2={totalW}
        y1={streetY + street / 2}
        y2={streetY + street / 2}
        stroke="#fff"
        strokeWidth={0.25}
        strokeDasharray="2.5 2"
      />
      <text x={1} y={streetY + street - 1} fontSize={fs * 0.85} fill="#5b6470">
        Street
      </text>
      {/* house / garage */}
      <rect x={Math.max(0, x0 - 5)} y={0} width={Math.min(totalW, width + 10)} height={house - 0.6} fill="#f3ece0" stroke="#b9a98f" strokeWidth={0.2} />
      <rect x={x0 + width * 0.08} y={house - 1.1} width={width * 0.84} height={0.5} fill="#8a7a62" />
      <text x={totalW / 2} y={house / 2} fontSize={fs} textAnchor="middle" dominantBaseline="middle" fill="#6b5d48" fontWeight={600}>
        House / garage
      </text>
      {/* driveway */}
      <rect x={x0} y={y0} width={width} height={length} fill="#f4f5f7" stroke="#9aa3ad" strokeWidth={0.2} />

      {/* door swing zone (door end faces the house) */}
      {doorH > 0.5 && (
        <>
          <rect
            x={dx}
            y={dy - doorH}
            width={d.width}
            height={doorH}
            fill="none"
            className={style.stroke}
            strokeWidth={0.15}
            strokeDasharray="0.7 0.5"
            opacity={0.7}
          />
          {doorH >= fs * 1.6 && (
            <text x={dx + d.width / 2} y={dy - doorH / 2} fontSize={fs * 0.7} textAnchor="middle" dominantBaseline="middle" className={style.ink}>
              Door swing
            </text>
          )}
        </>
      )}

      {/* dumpster */}
      <rect x={dx} y={dy} width={d.width} height={d.length} rx={0.4} className={`${style.fill} ${style.stroke}`} strokeWidth={0.3} />
      <rect x={dx + 0.7} y={dy + 0.7} width={d.width - 1.4} height={d.length - 1.4} rx={0.2} fill="none" stroke="#fff" strokeWidth={0.12} opacity={0.6} />
      <text x={dx + d.width / 2} y={dy + d.length / 2 - fs * 0.6} fontSize={fs * 1.05} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontWeight={700}>
        {sizeYards} yd
      </text>
      <text x={dx + d.width / 2} y={dy + d.length / 2 + fs * 0.7} fontSize={fs * 0.75} textAnchor="middle" dominantBaseline="middle" fill="#fff">
        {d.length}′ × {d.width}′
      </text>

      {/* driveway length dimension */}
      <line x1={x0 - 2} x2={x0 - 2} y1={y0} y2={y0 + length} stroke="#475569" strokeWidth={0.15} />
      <line x1={x0 - 2.7} x2={x0 - 1.3} y1={y0} y2={y0} stroke="#475569" strokeWidth={0.15} />
      <line x1={x0 - 2.7} x2={x0 - 1.3} y1={y0 + length} y2={y0 + length} stroke="#475569" strokeWidth={0.15} />
      <text
        x={x0 - 3.4}
        y={y0 + length / 2}
        fontSize={fs * 0.9}
        textAnchor="middle"
        fill="#334155"
        fontWeight={600}
        transform={`rotate(-90 ${x0 - 3.4} ${y0 + length / 2})`}
      >
        {length} ft long
      </text>
      {/* driveway width dimension */}
      <line x1={x0} x2={x0 + width} y1={streetY + 1.6} y2={streetY + 1.6} stroke="#475569" strokeWidth={0.15} />
      <line x1={x0} x2={x0} y1={streetY + 0.9} y2={streetY + 2.3} stroke="#475569" strokeWidth={0.15} />
      <line x1={x0 + width} x2={x0 + width} y1={streetY + 0.9} y2={streetY + 2.3} stroke="#475569" strokeWidth={0.15} />
      <text x={x0 + width / 2} y={streetY + 1.6 + fs * 1.1} fontSize={fs * 0.9} textAnchor="middle" fill="#334155" fontWeight={600}>
        {width} ft wide
      </text>

      {/* car parked on the street, for scale */}
      {totalW - (x0 + width) >= 4 && (
        <g>
          <rect x={carX} y={streetY + 4} width={Math.min(CAR_FT.length, totalW - carX - 0.5)} height={CAR_FT.width} rx={1.4} fill="#64748b" />
          <text x={carX + 0.8} y={streetY + 4 + CAR_FT.width / 2} fontSize={fs * 0.7} dominantBaseline="middle" fill="#fff">
            Car
          </text>
        </g>
      )}
    </svg>
  );
}

/** Top-down footprint for street or yard placement, with a parked car for scale. */
function Footprint({ sizeYards, spot }: { sizeYards: number; spot: "street" | "yard" }) {
  const d = getDims(sizeYards);
  const gap = 4;
  const pad = 3;
  const lane = 8; // a typical curbside parking lane
  const totalW = pad + d.length + gap + CAR_FT.length + pad;
  const band = spot === "street" ? 5 : 4; // sidewalk strip or margin above
  const totalH = band + Math.max(lane, d.width) + (spot === "street" ? 9 : 4);
  const fs = totalW / 30;
  const y = band + (spot === "street" ? 0 : 0.5);
  const carX = pad + d.length + gap;

  return (
    <svg
      viewBox={`0 0 ${totalW} ${totalH}`}
      className="w-full rounded-lg border border-border"
      role="img"
      aria-label={`Top-down scale drawing: ${sizeYards}-yard dumpster, ${d.length} by ${d.width} feet, ${
        spot === "street" ? "parked along the curb" : "in a yard"
      } beside a car for scale.`}
    >
      {spot === "street" ? (
        <>
          <rect x={0} y={0} width={totalW} height={totalH} fill="#d5d9de" />
          <rect x={0} y={0} width={totalW} height={band - 0.5} fill="#eaf4e4" />
          <rect x={0} y={band - 0.5} width={totalW} height={0.5} fill="#9aa3ad" />
          <text x={1} y={band - 1.4} fontSize={fs * 0.85} fill="#5b6470">
            Curb and sidewalk
          </text>
          <line
            x1={0}
            x2={totalW}
            y1={band + lane + 0.6}
            y2={band + lane + 0.6}
            stroke="#fff"
            strokeWidth={0.2}
            strokeDasharray="2.5 2"
          />
          <text x={1} y={totalH - 1.2} fontSize={fs * 0.85} fill="#5b6470">
            Street
          </text>
        </>
      ) : (
        <>
          <rect x={0} y={0} width={totalW} height={totalH} fill="#eaf4e4" />
          <text x={1} y={fs * 1.6} fontSize={fs * 0.85} fill="#5b6470">
            Yard or lot
          </text>
        </>
      )}

      <rect x={pad} y={y} width={d.length} height={d.width} rx={0.4} className="fill-primary stroke-primary" strokeWidth={0.3} />
      <rect x={pad + 0.7} y={y + 0.7} width={d.length - 1.4} height={d.width - 1.4} rx={0.2} fill="none" stroke="#fff" strokeWidth={0.12} opacity={0.6} />
      <text x={pad + d.length / 2} y={y + d.width / 2 - fs * 0.55} fontSize={fs * 1.1} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontWeight={700}>
        {sizeYards} yd
      </text>
      <text x={pad + d.length / 2} y={y + d.width / 2 + fs * 0.75} fontSize={fs * 0.8} textAnchor="middle" dominantBaseline="middle" fill="#fff">
        {d.length}′ × {d.width}′
      </text>

      <rect x={carX} y={y + (d.width - CAR_FT.width) / 2} width={CAR_FT.length} height={CAR_FT.width} rx={1.4} fill="#64748b" />
      <text x={carX + CAR_FT.length / 2} y={y + d.width / 2} fontSize={fs * 0.8} textAnchor="middle" dominantBaseline="middle" fill="#fff">
        Car, for scale
      </text>
    </svg>
  );
}

const DrivewayFitChecker = ({
  sizeYards,
  availableSizes,
  onApply,
  onChange,
  title = "Will it fit in my driveway?",
  className = "",
}: Props) => {
  const sizes = availableSizes?.length ? availableSizes : DUMPSTER_SIZES;
  const [size, setSize] = useState<number>(sizeYards ?? (sizes.includes(20) ? 20 : sizes[0]));
  const [lengthInput, setLengthInput] = useState("40");
  const [widthInput, setWidthInput] = useState("12");
  const [factors, setFactors] = useState<SiteFactors>(DEFAULT_FACTORS);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    if (sizeYards) setSize(sizeYards);
  }, [sizeYards]);

  const length = clamp(Number(lengthInput) || 0, 8, 200);
  const width = clamp(Number(widthInput) || 0, 6, 80);
  const spot = factors.spot;
  const onDriveway = spot === "driveway";

  const fit = useMemo(() => checkFit(size, length, width), [size, length, width]);
  const tips = useMemo(() => siteAdvice(factors, fit), [factors, fit]);
  const best = useMemo(() => largestComfortableSize(length, width, sizes), [length, width, sizes]);
  const dims = getDims(size);
  const style = STATUS_STYLE[fit.status];
  const StatusIcon = fit.status === "fits" ? CheckCircle2 : fit.status === "tight" ? AlertTriangle : XCircle;

  // Report changes upward without making the parent's callback a dependency.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    onChangeRef.current?.({
      sizeYards: size,
      spot: factors.spot,
      summary: placementSummary(size, length, width, factors),
      status: fit.status,
    });
  }, [size, length, width, factors, fit.status]);

  const set = <K extends keyof SiteFactors>(key: K, value: SiteFactors[K]) => {
    setFactors((f) => ({ ...f, [key]: value }));
    setApplied(false);
  };

  const suggestion =
    fit.status !== "fits" && best && best !== size && sizes.includes(best)
      ? `A ${best}-yard is the largest size that fits comfortably.`
      : fit.status === "no-fit"
        ? "Consider street placement (may need a permit) or a smaller size."
        : null;

  const curbSpace =
    dims.length <= 12 ? "a little over half a parking space" : dims.length <= 16 ? "most of one parking space" : "one full parking space";

  return (
    <div className={`bg-card border border-border rounded-xl p-5 sm:p-6 ${className}`}>
      <div className="flex items-center gap-2 mb-1">
        <Ruler className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
      </div>
      <p className="text-sm text-muted-foreground mb-5">
        Rough measurements are fine. Pacing it off works: one big step is about 3 feet. The drawing
        is to scale.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* INPUTS */}
        <div className="min-w-0 space-y-5">
          <div>
            <p className="text-xs uppercase tracking-wide font-medium text-foreground mb-2">Where will it go?</p>
            <div className="grid grid-cols-3 gap-2">
              {SPOTS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set("spot", s)}
                  aria-pressed={spot === s}
                  className={`rounded-lg border px-2 py-2 text-sm font-semibold transition-colors ${
                    spot === s
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-primary"
                  }`}
                >
                  {SPOT_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wide font-medium text-foreground mb-2">Dumpster size</p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSize(s);
                    setApplied(false);
                  }}
                  aria-pressed={size === s}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                    size === s
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-primary"
                  }`}
                >
                  {s} yd
                </button>
              ))}
            </div>
          </div>

          {onDriveway && (
            <div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="dw-length" className="text-xs uppercase tracking-wide">
                    Driveway length (ft)
                  </Label>
                  <Input
                    id="dw-length"
                    type="number"
                    inputMode="decimal"
                    min={8}
                    max={200}
                    value={lengthInput}
                    onChange={(e) => {
                      setLengthInput(e.target.value);
                      setApplied(false);
                    }}
                    className="mt-1 bg-background"
                  />
                </div>
                <div>
                  <Label htmlFor="dw-width" className="text-xs uppercase tracking-wide">
                    Driveway width (ft)
                  </Label>
                  <Input
                    id="dw-width"
                    type="number"
                    inputMode="decimal"
                    min={6}
                    max={80}
                    value={widthInput}
                    onChange={(e) => {
                      setWidthInput(e.target.value);
                      setApplied(false);
                    }}
                    className="mt-1 bg-background"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setLengthInput(String(p.length));
                      setWidthInput(String(p.width));
                      setApplied(false);
                    }}
                    className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground hover:border-primary hover:text-foreground"
                  >
                    {p.label} ({p.length}×{p.width})
                  </button>
                ))}
              </div>
            </div>
          )}

          {spot === "street" && (
            <div>
              <Label htmlFor="dw-area" className="text-xs uppercase tracking-wide">
                Which area is the street in?
              </Label>
              <select
                id="dw-area"
                className={selectClass}
                value={factors.permitArea}
                onChange={(e) => set("permitArea", e.target.value as PermitArea | "")}
              >
                <option value="">Choose an area</option>
                {Object.entries(PERMIT_AREAS).map(([v, a]) => (
                  <option key={v} value={v}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {onDriveway && (
              <div>
                <Label htmlFor="dw-surface" className="text-xs uppercase tracking-wide">Surface</Label>
                <select id="dw-surface" className={selectClass} value={factors.surface} onChange={(e) => set("surface", e.target.value as Surface)}>
                  {Object.entries(SURFACE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <Label htmlFor="dw-slope" className="text-xs uppercase tracking-wide">Slope</Label>
              <select id="dw-slope" className={selectClass} value={factors.slope} onChange={(e) => set("slope", e.target.value as Slope)}>
                {Object.entries(SLOPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            {onDriveway && (
              <>
                <div>
                  <Label htmlFor="dw-side" className="text-xs uppercase tracking-wide">Which side?</Label>
                  <select id="dw-side" className={selectClass} value={factors.side} onChange={(e) => set("side", e.target.value as SidePosition)}>
                    <option value="left">Left side</option>
                    <option value="center">Centered</option>
                    <option value="right">Right side</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="dw-depth" className="text-xs uppercase tracking-wide">How far back?</Label>
                  <select id="dw-depth" className={selectClass} value={factors.depth} onChange={(e) => set("depth", e.target.value as DepthPosition)}>
                    <option value="house">Near the house</option>
                    <option value="middle">Middle</option>
                    <option value="street">Near the street</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="text-xs uppercase tracking-wide font-medium text-foreground">Anything else about the spot?</p>
            {SITE_FLAGS.map(([key, label]) => (
              <label key={key} className="flex items-start gap-2 cursor-pointer text-sm text-foreground">
                <Checkbox
                  className="mt-0.5"
                  checked={factors[key]}
                  onCheckedChange={(c) => set(key, c === true)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* RESULT */}
        <div className="min-w-0 space-y-4">
          {onDriveway ? (
            <Diagram
              length={length}
              width={width}
              sizeYards={size}
              status={fit.status}
              side={factors.side}
              depth={factors.depth}
            />
          ) : (
            <Footprint sizeYards={size} spot={spot} />
          )}

          {onDriveway ? (
            <div className={`rounded-lg border p-4 ${style.box}`} aria-live="polite">
              <p className={`flex items-center gap-2 font-bold ${style.text}`}>
                <StatusIcon className="h-5 w-5 shrink-0" />
                {fit.headline}
              </p>
              {suggestion && <p className={`text-sm mt-1 ${style.text}`}>{suggestion}</p>}
              <ul className="mt-3 space-y-1.5 text-sm text-foreground">
                {fit.warnings.map((w) => (
                  <li key={w} className="flex gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-warn" />
                    {w}
                  </li>
                ))}
                {fit.good.map((g) => (
                  <li key={g} className="flex gap-2">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-ok" />
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-secondary p-4" aria-live="polite">
              <p className="flex items-center gap-2 font-bold text-secondary-foreground">
                <Info className="h-5 w-5 shrink-0" />
                A {size}-yard dumpster covers about {dims.length} × {dims.width} ft.
              </p>
              <ul className="mt-3 space-y-1.5 text-sm text-foreground list-disc pl-5">
                {spot === "street" ? (
                  <li>
                    Along the curb that is {curbSpace}, sitting {dims.width} ft out from the curb.
                  </li>
                ) : (
                  <li>It needs a flat, firm patch at least that big, plus room to open the rear door.</li>
                )}
                <li>
                  The truck needs about {TRUCK_WIDTH_FT} ft of width and roughly {TRUCK_APPROACH_FT} ft of
                  straight run to set it down.
                </li>
              </ul>
            </div>
          )}

          <div className="rounded-lg border border-border bg-background p-4">
            <p className="font-semibold text-sm text-foreground mb-2">Tips for your spot</p>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
              {tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          {onApply && (
            <Button
              type="button"
              variant="outline"
              className="w-full font-semibold"
              onClick={() => {
                onApply(placementSummary(size, length, width, factors));
                setApplied(true);
              }}
            >
              {applied ? "Added to your placement notes ✓" : "Add these details to my placement notes"}
            </Button>
          )}
          <p className="text-xs text-muted-foreground">
            Sizes and clearances are approximate. The driver makes the final call on placement.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DrivewayFitChecker;

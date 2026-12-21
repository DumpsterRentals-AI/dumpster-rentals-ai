import { LARGEST_SIZE, PERSON_HEIGHT_FT, getSize } from "@/lib/dumpster-sizes";
import { cn } from "@/lib/utils";

type Level = "ok" | "warn" | "bad";

type Props = {
  yards: number;
  /**
   * How full the load makes it, where 1 is level with the rim. Leave out to draw
   * the empty dumpster only.
   */
  fill?: number;
  /** Colour of the load. */
  level?: Level;
  /**
   * Draw every size on the same scale (the largest size sets the frame), so
   * cards placed side by side can be compared by eye.
   */
  sharedScale?: boolean;
  /** Dimension lines and text. Turn off for small cards that print the size underneath. */
  labels?: boolean;
  className?: string;
};

const LEVEL_FILL: Record<Level, string> = {
  ok: "fill-ok",
  warn: "fill-warn",
  bad: "fill-bad",
};

/**
 * Flat side view of a dumpster, drawn to scale in feet beside a 5 ft 9 in
 * person. The viewBox is in feet, so the browser does the scaling.
 */
const DumpsterDiagram = ({ yards, fill, level = "ok", sharedScale = true, labels = true, className = "" }: Props) => {
  const size = getSize(yards);
  const frameLength = sharedScale ? LARGEST_SIZE.length : size.length;
  const frameHeight = sharedScale ? LARGEST_SIZE.height : Math.max(size.height, PERSON_HEIGHT_FT);

  const personZone = 3.2;
  const rightPad = labels ? 4.6 : 0.8;
  const topPad = labels ? 1.6 : 0.8;
  const bottomPad = labels ? 3 : 0.6;
  const totalW = personZone + frameLength + rightPad;
  const totalH = topPad + Math.max(frameHeight, PERSON_HEIGHT_FT) + bottomPad;
  const ground = totalH - bottomPad;
  const fs = totalW / 26;

  const x = personZone;
  const top = ground - size.height;
  const px = personZone / 2 - 0.2;

  const shown = fill == null ? null : Math.max(0, fill);
  const inside = shown == null ? 0 : Math.min(shown, 1) * size.height;
  const over = shown != null && shown > 1 ? Math.min(shown - 1, 0.5) * size.height : 0;

  const ribs = Math.max(2, Math.round(size.length / 4));

  return (
    <svg
      viewBox={`0 0 ${totalW} ${totalH}`}
      // A width passed in replaces the full width. Left side by side, the stylesheet's order would pick between them.
      className={cn("w-full", className)}
      role="img"
      aria-label={`Side view to scale: ${size.yd} yard dumpster, ${size.length} feet long and ${size.height} feet high, next to a person 5 feet 9 inches tall.${
        shown != null ? ` The load fills about ${Math.round(shown * 100)} percent.` : ""
      }`}
    >
      {/* ground */}
      <line x1={0.4} x2={totalW - 0.4} y1={ground} y2={ground} className="stroke-border" strokeWidth={0.12} />

      {/* person, for scale */}
      <g className="fill-muted-foreground" opacity={0.75}>
        <circle cx={px} cy={ground - PERSON_HEIGHT_FT + 0.45} r={0.45} />
        <rect x={px - 0.6} y={ground - PERSON_HEIGHT_FT + 1.05} width={1.2} height={2.35} rx={0.35} />
        <rect x={px - 0.55} y={ground - 2.45} width={0.48} height={2.45} rx={0.2} />
        <rect x={px + 0.07} y={ground - 2.45} width={0.48} height={2.45} rx={0.2} />
      </g>
      {labels && (
        <text x={px} y={ground + fs * 1.15} fontSize={fs * 0.72} textAnchor="middle" className="fill-muted-foreground">
          5′9″
        </text>
      )}

      {/* dumpster body */}
      <rect
        x={x}
        y={top}
        width={size.length}
        height={size.height}
        rx={0.18}
        className="fill-secondary stroke-primary"
        strokeWidth={0.2}
      />

      {/* load */}
      {inside > 0 && (
        <rect
          x={x + 0.1}
          y={ground - inside}
          width={size.length - 0.2}
          height={inside - 0.1}
          className={LEVEL_FILL[level]}
          opacity={0.8}
        />
      )}
      {over > 0 && (
        <path
          d={`M ${x + 0.6} ${top} Q ${x + size.length / 2} ${top - over * 2} ${x + size.length - 0.6} ${top} Z`}
          className="fill-bad"
          opacity={0.8}
        />
      )}

      {/* side ribs, so it reads as a steel container */}
      {Array.from({ length: ribs - 1 }, (_, i) => {
        const rx = x + (size.length / ribs) * (i + 1);
        return (
          <line key={i} x1={rx} x2={rx} y1={top + 0.25} y2={ground - 0.25} className="stroke-primary" strokeWidth={0.1} opacity={0.35} />
        );
      })}
      {/* rim */}
      <line x1={x} x2={x + size.length} y1={top} y2={top} className="stroke-primary" strokeWidth={0.34} strokeLinecap="round" />

      {labels && (
        <>
      {/* length */}
      <g className="stroke-foreground" strokeWidth={0.08} opacity={0.7}>
        <line x1={x} x2={x + size.length} y1={ground + 0.75} y2={ground + 0.75} />
        <line x1={x} x2={x} y1={ground + 0.4} y2={ground + 1.1} />
        <line x1={x + size.length} x2={x + size.length} y1={ground + 0.4} y2={ground + 1.1} />
      </g>
      <text
        x={x + size.length / 2}
        y={ground + 0.75 + fs * 1.25}
        fontSize={fs * 0.9}
        textAnchor="middle"
        fontWeight={600}
        className="fill-foreground"
      >
        {size.length} ft long
      </text>

      {/* height */}
      <g className="stroke-foreground" strokeWidth={0.08} opacity={0.7}>
        <line x1={x + size.length + 0.75} x2={x + size.length + 0.75} y1={top} y2={ground} />
        <line x1={x + size.length + 0.4} x2={x + size.length + 1.1} y1={top} y2={top} />
        <line x1={x + size.length + 0.4} x2={x + size.length + 1.1} y1={ground} y2={ground} />
      </g>
      <text
        x={x + size.length + 1.25}
        y={top + size.height / 2}
        fontSize={fs * 0.9}
        dominantBaseline="middle"
        fontWeight={600}
        className="fill-foreground"
      >
        {size.height} ft
      </text>
        </>
      )}
    </svg>
  );
};

export default DumpsterDiagram;

import { PERSON_HEIGHT_FT, getSize } from "@/lib/dumpster-sizes";

/** Standard two-car garage door, in feet. */
const GARAGE_DOOR = { width: 16, height: 7 };
/** Standard front door, in feet. */
const FRONT_DOOR = { width: 3, height: 6.67 };

/**
 * The home page's picture: our most-ordered size on a driveway, in front of a
 * two-car garage and beside a 5 ft 9 in person. Flat and to scale: the viewBox
 * is in feet, so every shape is drawn at its real size and the browser does
 * the scaling. The dumpster's measurements come from dumpster-sizes.ts.
 */
const HeroScene = ({ yards = 20, className = "" }: { yards?: number; className?: string }) => {
  const size = getSize(yards);

  const ground = 21.5;
  const wall = { left: 3, right: 31, height: 9 };
  const wallTop = ground - wall.height;
  const peak = { x: (wall.left + wall.right) / 2, y: ground - 17.8 };
  const garageX = 12;
  const doorX = 5.5;

  // On the driveway, in front of the garage door and running past the corner of the house.
  const dumpsterX = 17;
  const dumpsterTop = ground - size.height;
  const dumpsterEnd = dumpsterX + size.length;
  const ribs = Math.max(2, Math.round(size.length / 3));

  const personX = dumpsterEnd + 2.6;
  const width = personX + 3.9;
  const height = ground + 3.7;
  const labelY = ground + 2.75;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full ${className}`}
      role="img"
      aria-label={`Drawn to scale: a ${size.yd} yard dumpster, ${size.length} feet long and ${size.height} feet high, on a driveway in front of a two-car garage with a ${GARAGE_DOOR.width} foot door, beside a person 5 feet 9 inches tall.`}
    >
      {/* house */}
      <polygon
        points={`${wall.left - 1.4},${wallTop + 0.2} ${peak.x},${peak.y} ${wall.right + 1.4},${wallTop + 0.2}`}
        className="fill-muted-foreground"
        opacity={0.5}
      />
      <rect
        x={wall.left}
        y={wallTop}
        width={wall.right - wall.left}
        height={wall.height}
        className="fill-card stroke-input"
        strokeWidth={0.14}
      />
      <rect x={peak.x - 1.4} y={ground - 14.6} width={2.8} height={2.8} rx={0.15} className="fill-card" opacity={0.85} />

      {/* front door */}
      <rect
        x={doorX}
        y={ground - FRONT_DOOR.height}
        width={FRONT_DOOR.width}
        height={FRONT_DOOR.height}
        className="fill-muted-foreground"
        opacity={0.7}
      />
      <circle cx={doorX + FRONT_DOOR.width - 0.5} cy={ground - 3.1} r={0.16} className="fill-card" />

      {/* garage door */}
      <rect
        x={garageX}
        y={ground - GARAGE_DOOR.height}
        width={GARAGE_DOOR.width}
        height={GARAGE_DOOR.height}
        className="fill-muted stroke-input"
        strokeWidth={0.14}
      />
      {[1, 2, 3].map((panel) => (
        <line
          key={panel}
          x1={garageX}
          x2={garageX + GARAGE_DOOR.width}
          y1={ground - GARAGE_DOOR.height + (GARAGE_DOOR.height / 4) * panel}
          y2={ground - GARAGE_DOOR.height + (GARAGE_DOOR.height / 4) * panel}
          className="stroke-input"
          strokeWidth={0.1}
        />
      ))}
      <text
        x={garageX + GARAGE_DOOR.width / 2}
        y={ground - GARAGE_DOOR.height - 0.65}
        fontSize={0.95}
        textAnchor="middle"
        className="fill-muted-foreground"
      >
        {GARAGE_DOOR.width} ft garage door
      </text>

      {/* ground and driveway */}
      <line x1={0.4} x2={width - 0.4} y1={ground} y2={ground} className="stroke-input" strokeWidth={0.14} />
      <rect x={garageX - 1.5} y={ground} width={width - garageX} height={0.42} className="fill-border" />

      {/* dumpster */}
      <rect
        x={dumpsterX}
        y={dumpsterTop}
        width={size.length}
        height={size.height}
        rx={0.2}
        className="fill-primary"
      />
      {Array.from({ length: ribs - 1 }, (_, i) => {
        const x = dumpsterX + (size.length / ribs) * (i + 1);
        return (
          <line
            key={i}
            x1={x}
            x2={x}
            y1={dumpsterTop + 0.3}
            y2={ground - 0.3}
            className="stroke-cta"
            strokeWidth={0.16}
            opacity={0.75}
          />
        );
      })}
      <line
        x1={dumpsterX}
        x2={dumpsterEnd}
        y1={dumpsterTop}
        y2={dumpsterTop}
        className="stroke-cta"
        strokeWidth={0.42}
        strokeLinecap="round"
      />

      {/* person, for scale */}
      <g className="fill-foreground" opacity={0.72}>
        <circle cx={personX} cy={ground - PERSON_HEIGHT_FT + 0.45} r={0.45} />
        <rect x={personX - 0.6} y={ground - PERSON_HEIGHT_FT + 1.05} width={1.2} height={2.35} rx={0.35} />
        <rect x={personX - 0.55} y={ground - 2.45} width={0.48} height={2.45} rx={0.2} />
        <rect x={personX + 0.07} y={ground - 2.45} width={0.48} height={2.45} rx={0.2} />
      </g>
      <text x={personX} y={labelY} fontSize={0.95} textAnchor="middle" className="fill-muted-foreground">
        5 ft 9 in
      </text>

      {/* dumpster length */}
      <g className="stroke-foreground" strokeWidth={0.09} opacity={0.7}>
        <line x1={dumpsterX} x2={dumpsterEnd} y1={ground + 1.15} y2={ground + 1.15} />
        <line x1={dumpsterX} x2={dumpsterX} y1={ground + 0.8} y2={ground + 1.5} />
        <line x1={dumpsterEnd} x2={dumpsterEnd} y1={ground + 0.8} y2={ground + 1.5} />
      </g>
      <text
        x={dumpsterX + size.length / 2}
        y={labelY}
        fontSize={1.15}
        textAnchor="middle"
        fontWeight={600}
        className="fill-foreground"
      >
        {size.yd} yard dumpster, {size.length} ft long
      </text>
    </svg>
  );
};

export default HeroScene;

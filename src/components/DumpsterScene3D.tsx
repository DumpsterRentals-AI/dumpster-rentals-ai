import { useEffect, useMemo, useRef, useState } from "react";
import DumpsterDiagram from "@/components/DumpsterDiagram";
import { getSize } from "@/lib/dumpster-sizes";
import { packLayout, type ItemKind, type ListedItem } from "@/lib/size-helper/items";
import type { ProjectKey } from "@/lib/size-helper/projects";
import type { Scene, SceneState } from "@/lib/scene3d/engine";

type Level = "ok" | "warn" | "bad";

type Props = {
  yards: number;
  /** How full the load makes it, where 1 is level with the rim. */
  fill: number;
  level?: Level;
  /** Which debris mix to draw for a project load. */
  projectKey?: ProjectKey;
  /** Listed pieces. When given, each one is drawn at its real size in place of the loose load. */
  items?: ListedItem[];
  className?: string;
};

/** The site's project names mapped to the debris mixes the scene knows. */
const DEBRIS_MIX: Record<ProjectKey, string> = {
  kitchen: "kitchen",
  bath: "bath",
  roof: "roof",
  garage: "clean",
  house: "clean",
  floor: "floor",
  deck: "deck",
  yard: "yard",
  concrete: "concrete",
  move: "move",
};

/** Quiet, varied colours for upholstery and other pieces that take a colour. */
const PIECE_COLOURS = ["#6b7c8f", "#8a6f5a", "#5f7f6e", "#9a8f80", "#4f5d6b", "#b08968"];
const KIND_ORDER: ItemKind[] = ["couch", "chair", "table", "flat", "tv", "appl", "bag", "cbox", "roll", "box"];

const cssColour = (name: string, fallback: string) => {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value ? `hsl(${value.replace(/\s+/g, ", ")})` : fallback;
};

/**
 * Rotatable 3D view of the dumpster with the load inside it and a person for
 * scale. The 3D code loads only when this is shown. Where 3D is not available
 * (old device, WebGL turned off) the flat side drawing is shown instead.
 */
const DumpsterScene3D = ({ yards, fill, level = "ok", projectKey = "move", items, className = "" }: Props) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [touched, setTouched] = useState(false);

  const size = getSize(yards);

  const state: SceneState = useMemo(() => {
    const layout = items && items.length ? packLayout(items, size) : null;
    const percent = Math.round(Math.max(0, fill) * 100);
    return {
      yd: size.yd,
      len: size.length,
      w: size.width,
      h: size.height,
      fill,
      proj: DEBRIS_MIX[projectKey] ?? "move",
      items: layout?.placed.map((piece) => ({
        ...piece,
        col: PIECE_COLOURS[(KIND_ORDER.indexOf(piece.kind) + piece.name.length) % PIECE_COLOURS.length],
      })),
      ptop: layout?.top,
      fillText: fill > 0 ? `${percent}% full` : undefined,
      fillColor: level === "bad" ? "#b7372b" : level === "warn" ? "#9b6508" : undefined,
    };
  }, [size, fill, level, projectKey, items]);

  // Start the scene once. The engine and three.js arrive as their own download.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { createScene } = await import("@/lib/scene3d/engine.js");
        if (cancelled || !stageRef.current || !canvasRef.current || !tagsRef.current) return;
        sceneRef.current = createScene(stageRef.current, canvasRef.current, tagsRef.current, {
          accent: cssColour("--primary", "#059669"),
        });
        setReady(true);
      } catch (error) {
        console.info("3D view unavailable, showing the side drawing instead.");
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !sceneRef.current) return;
    try {
      sceneRef.current.update(state);
    } catch (error) {
      setFailed(true);
    }
  }, [ready, state]);

  if (failed) return <DumpsterDiagram yards={yards} fill={fill} level={level} className={className} />;

  return (
    <div
      ref={stageRef}
      className={`relative w-full h-72 sm:h-96 overflow-hidden rounded-lg bg-muted touch-pan-y ${className}`}
      role="img"
      aria-label={`3D view to scale: ${size.yd} yard dumpster, ${size.length} feet long, ${size.width} feet wide and ${size.height} feet high, next to a person 5 feet 9 inches tall.${
        fill > 0 ? ` The load fills about ${Math.round(fill * 100)} percent.` : ""
      }`}
      onPointerDown={() => setTouched(true)}
    >
      <canvas ref={canvasRef} className="block w-full h-full cursor-grab active:cursor-grabbing" />
      <div ref={tagsRef} className="absolute inset-0 pointer-events-none" aria-hidden="true" />
      {!ready && (
        <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Loading the 3D view…</p>
      )}
      {ready && !touched && (
        <p className="absolute top-3 right-3 rounded-full bg-foreground/85 px-3 py-1.5 text-xs font-semibold text-background pointer-events-none">
          Drag to rotate
        </p>
      )}
    </div>
  );
};

export default DumpsterScene3D;

/// <reference types="google.maps" />
import { useEffect, useRef, useState } from "react";
import { formatDims, getSize } from "@/lib/dumpster-sizes";
import { closestZoom, loadGoogleMaps } from "@/lib/google-maps";
import { footprintPixels, moveByFeet, type LatLng, type MapPlacement } from "@/lib/map-placement";

type Props = {
  /** Where the dumpster sits and which way it is turned. */
  placement: MapPlacement;
  sizeYards: number;
  /** Called when the customer drops the dumpster somewhere new. Leave out for a view-only map. */
  onMove?: (to: LatLng) => void;
  /** Called if the map cannot be shown at all. */
  onError?: () => void;
  className?: string;
};

type Drawn = { placement: MapPlacement; sizeYards: number; movable: boolean };

/** Fingers need a bigger target than a 20 px wide box. */
const MIN_GRAB_PX = 44;
const START_ZOOM = 20;

const MOVE_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M2 12h20M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3"/></svg>';

/**
 * The dumpster drawn on the map: an orange box kept to the map's scale that the
 * customer can drag with a mouse or finger, or nudge with the arrow keys.
 */
function createFootprint(
  maps: typeof google.maps,
  map: google.maps.Map,
  initial: Drawn,
  onDrop: (to: LatLng) => void,
) {
  class Footprint extends maps.OverlayView {
    private state = initial;
    private readonly grab = document.createElement("div");
    private readonly box = document.createElement("div");
    private readonly icon = document.createElement("div");
    private drag: { x: number; y: number; from: google.maps.Point } | null = null;

    constructor() {
      super();
      this.grab.className =
        "absolute flex items-center justify-center touch-none select-none rounded outline-none focus-visible:ring-2 focus-visible:ring-white";
      this.box.className =
        "flex items-center justify-center rounded-[3px] border-2 border-white bg-cta/90 text-white shadow-[0_1px_6px_rgba(0,0,0,0.5)]";
      this.icon.innerHTML = MOVE_ICON;
      this.box.appendChild(this.icon);
      this.grab.appendChild(this.box);

      this.grab.addEventListener("pointerdown", (e) => {
        const projection = this.getProjection();
        if (!this.state.movable || !projection) return;
        const from = projection.fromLatLngToDivPixel(new maps.LatLng(this.state.placement));
        if (!from) return;
        e.preventDefault();
        this.grab.setPointerCapture(e.pointerId);
        this.drag = { x: e.clientX, y: e.clientY, from };
        this.grab.style.cursor = "grabbing";
      });
      this.grab.addEventListener("pointermove", (e) => {
        const projection = this.getProjection();
        if (!this.drag || !projection) return;
        const to = projection.fromDivPixelToLatLng(
          new maps.Point(this.drag.from.x + e.clientX - this.drag.x, this.drag.from.y + e.clientY - this.drag.y),
        );
        if (!to) return;
        this.state = { ...this.state, placement: { ...this.state.placement, lat: to.lat(), lng: to.lng() } };
        this.draw();
      });
      const drop = () => {
        if (!this.drag) return;
        this.drag = null;
        this.grab.style.cursor = "grab";
        onDrop({ lat: this.state.placement.lat, lng: this.state.placement.lng });
      };
      this.grab.addEventListener("pointerup", drop);
      this.grab.addEventListener("pointercancel", drop);

      this.grab.addEventListener("keydown", (e) => {
        if (!this.state.movable) return;
        const step = e.shiftKey ? 5 : 1;
        const hop: Record<string, [number, number]> = {
          ArrowUp: [step, 0],
          ArrowDown: [-step, 0],
          ArrowRight: [0, step],
          ArrowLeft: [0, -step],
        };
        const by = hop[e.key];
        if (!by) return;
        e.preventDefault();
        e.stopPropagation();
        const to = moveByFeet(this.state.placement, by[0], by[1]);
        this.state = { ...this.state, placement: { ...this.state.placement, ...to } };
        this.draw();
        onDrop(to);
      });
    }

    onAdd() {
      this.getPanes()?.overlayMouseTarget.appendChild(this.grab);
      // Dragging the dumpster must not drag the map underneath it.
      maps.OverlayView.preventMapHitsAndGesturesFrom(this.grab);
    }

    onRemove() {
      this.grab.remove();
    }

    draw() {
      const projection = this.getProjection();
      if (!projection) return;
      const { placement, sizeYards, movable } = this.state;
      const at = projection.fromLatLngToDivPixel(new maps.LatLng(placement));
      if (!at) return;
      const px = footprintPixels(sizeYards, placement.lat, map.getZoom() ?? START_ZOOM);
      const size = getSize(sizeYards);

      // Heading 0 has the long side running north to south, so the box is drawn tall.
      this.box.style.width = `${px.width}px`;
      this.box.style.height = `${px.length}px`;
      this.grab.style.width = `${Math.max(px.width, movable ? MIN_GRAB_PX : 0)}px`;
      this.grab.style.height = `${Math.max(px.length, movable ? MIN_GRAB_PX : 0)}px`;
      this.grab.style.left = `${at.x}px`;
      this.grab.style.top = `${at.y}px`;
      this.grab.style.transform = `translate(-50%, -50%) rotate(${placement.heading}deg)`;
      if (!this.drag) this.grab.style.cursor = movable ? "grab" : "default";

      const iconPx = Math.max(10, Math.min(22, px.width * 0.7));
      this.icon.style.width = `${iconPx}px`;
      this.icon.style.height = `${iconPx}px`;
      this.icon.style.transform = `rotate(${-placement.heading}deg)`;
      this.icon.style.display = movable ? "block" : "none";

      this.grab.tabIndex = movable ? 0 : -1;
      this.grab.setAttribute("role", movable ? "button" : "img");
      this.grab.setAttribute(
        "aria-label",
        movable
          ? `${sizeYards}-yard dumpster, ${size.length} by ${size.width} feet. Drag it, or use the arrow keys to move it one foot at a time.`
          : `${sizeYards}-yard dumpster, ${size.length} by ${size.width} feet.`,
      );
    }

    update(next: Drawn) {
      this.state = next;
      this.draw();
    }
  }

  const footprint = new Footprint();
  footprint.setMap(map);
  return footprint;
}

/**
 * An aerial photo of the property with the dumpster drawn on it to scale.
 * The parent owns where the dumpster is; this draws it and reports drags.
 */
const PlacementMap = ({ placement, sizeYards, onMove, onError, className = "" }: Props) => {
  const holder = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const footprintRef = useRef<ReturnType<typeof createFootprint> | null>(null);
  const [ready, setReady] = useState(false);

  // Latest values for the map callbacks, without rebuilding the map when they change.
  const latest = useRef({ placement, sizeYards, onMove, onError });
  latest.current = { placement, sizeYards, onMove, onError };

  useEffect(() => {
    let gone = false;
    (async () => {
      try {
        const maps = await loadGoogleMaps();
        const start = latest.current.placement;
        const zoom = await closestZoom(start, START_ZOOM);
        if (gone || !holder.current) return;

        const map = new maps.Map(holder.current, {
          center: { lat: start.lat, lng: start.lng },
          zoom,
          mapTypeId: "satellite",
          mapTypeControl: true,
          mapTypeControlOptions: { mapTypeIds: ["roadmap", "satellite"], position: maps.ControlPosition.TOP_RIGHT },
          zoomControl: true,
          cameraControl: false,
          // Straight-down photos only: the angled ones would put the box on a wall.
          tilt: 0,
          rotateControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          scaleControl: true,
          clickableIcons: false,
          // One finger scrolls the page, two move the map, so the form stays easy to scroll on a phone.
          gestureHandling: "cooperative",
        });
        map.addListener("tilt_changed", () => {
          if (map.getTilt()) map.setTilt(0);
        });
        mapRef.current = map;
        footprintRef.current = createFootprint(
          maps,
          map,
          { placement: start, sizeYards: latest.current.sizeYards, movable: Boolean(latest.current.onMove) },
          (to) => latest.current.onMove?.(to),
        );
        setReady(true);
      } catch {
        if (!gone) latest.current.onError?.();
      }
    })();
    return () => {
      gone = true;
      footprintRef.current?.setMap(null);
      footprintRef.current = null;
      mapRef.current = null;
    };
  }, []);

  const movable = Boolean(onMove);
  useEffect(() => {
    if (!ready) return;
    footprintRef.current?.update({ placement, sizeYards, movable });
    // Bring the dumpster back into view after a new address or a reset.
    const map = mapRef.current;
    const bounds = map?.getBounds();
    if (map && bounds && !bounds.contains(placement)) map.panTo(placement);
  }, [ready, placement, sizeYards, movable]);

  const size = getSize(sizeYards);

  return (
    <div className={`relative overflow-hidden rounded-lg border border-border bg-secondary ${className}`}>
      <div ref={holder} className="h-full w-full" />
      {!ready && (
        <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground" aria-live="polite">
          Loading the aerial photo…
        </p>
      )}
      {ready && (
        <p className="pointer-events-none absolute left-2 top-2 rounded-md bg-background/95 px-2.5 py-1.5 text-xs font-semibold text-foreground shadow">
          {sizeYards}-yard dumpster
          <span className="block font-normal text-muted-foreground">{formatDims(size)}, drawn to scale</span>
        </p>
      )}
    </div>
  );
};

export default PlacementMap;

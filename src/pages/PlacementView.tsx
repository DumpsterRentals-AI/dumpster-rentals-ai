import { Link, useLocation } from "react-router-dom";
import { ExternalLink, MapPin } from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PlacementMap from "@/components/PlacementMap";
import { Button } from "@/components/ui/button";
import { formatDims, getSize } from "@/lib/dumpster-sizes";
import { hasMapsKey } from "@/lib/google-maps";
import { compassAxis, parsePlacementQuery } from "@/lib/map-placement";

/**
 * The link saved in an order's placement notes opens this page: the spot the
 * customer marked, shown on the aerial photo for the driver and the office.
 */
const PlacementView = () => {
  const { search } = useLocation();
  const spot = parsePlacementQuery(search);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-10 max-w-4xl">
        <div className="flex items-center gap-2 mb-2">
          <MapPin className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Where the dumpster goes</h1>
        </div>

        {spot ? (
          <>
            <p className="text-muted-foreground mb-5">
              {spot.sizeYards}-yard dumpster, {formatDims(getSize(spot.sizeYards))}. The long side runs{" "}
              {compassAxis(spot.placement.heading)}. The orange box is drawn to scale where the customer put it.
            </p>
            {hasMapsKey ? (
              <PlacementMap className="h-[420px] sm:h-[560px]" placement={spot.placement} sizeYards={spot.sizeYards} />
            ) : (
              <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
                The aerial photo is not set up on this site. Open the spot in Google Maps instead.
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button asChild variant="outline">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${spot.placement.lat},${spot.placement.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Google Maps <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
              <span className="text-sm text-muted-foreground">
                {spot.placement.lat}, {spot.placement.lng}
              </span>
            </div>
          </>
        ) : (
          <div className="rounded-lg border border-border bg-card p-6">
            <p className="text-foreground">This link doesn't hold a placement.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Placement links come from an order's placement notes.{" "}
              <Link to="/" className="font-semibold text-primary hover:underline">
                Back to the home page
              </Link>
            </p>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default PlacementView;

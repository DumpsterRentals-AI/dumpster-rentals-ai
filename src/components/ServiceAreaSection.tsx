import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { describeServiceArea, useServiceArea } from "@/lib/service-area";
import { countOf } from "@/lib/utils";

/**
 * Where we deliver, built from the live service list in Supabase. When the
 * list can't be read the section still sends customers to the address check,
 * with no numbers and no place names.
 */
const ServiceAreaSection = () => {
  const { data: area } = useServiceArea();

  return (
    <section id="service-area" className="bg-background py-16 md:py-20">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-foreground md:text-4xl">Where we deliver</h2>
          <p className="mt-3 text-muted-foreground">
            {area ? `${describeServiceArea(area)} ` : ""}
            Enter your delivery address or ZIP code and we'll tell you if we deliver there, with the price of each
            size.
          </p>
          <Button variant="cta" size="lg" className="mt-6 w-full sm:w-auto" asChild>
            <Link to="/quote">Check your price</Link>
          </Button>
        </div>

        {area && (
          <div className="mx-auto mt-12 max-w-5xl space-y-10">
            {area.states.map((state) => (
              <div key={state.code}>
                <h3 className="flex flex-wrap items-baseline gap-x-3 border-b-2 border-primary pb-2 text-lg font-bold text-foreground">
                  {state.name}
                  <span className="text-sm font-normal text-muted-foreground">
                    {countOf(state.zipCount, "ZIP code", "ZIP codes")}
                  </span>
                </h3>
                <dl className="gap-x-10 md:columns-2">
                  {state.counties.map((county) => (
                    <div key={county.name} className="break-inside-avoid border-b border-border py-2.5 text-sm">
                      {county.name && <dt className="font-semibold text-foreground">{county.name}</dt>}
                      <dd className="text-muted-foreground">{county.towns.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default ServiceAreaSection;

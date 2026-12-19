import { Link } from "react-router-dom";
import { Ruler } from "lucide-react";
import QuoteForm from "@/components/QuoteForm";
import { useCity } from "@/context/CityContext";

const HeroSection = () => {
  const { city } = useCity();
  // "Northern Virginia" already names the state.
  const place = /virginia/i.test(city) ? city : `${city}, VA`;

  return (
    <section className="py-14 md:py-20 bg-hero">
      <div className="container mx-auto px-4 text-center">
        <h1 className="text-3xl md:text-5xl font-bold mb-4 max-w-3xl mx-auto leading-tight text-foreground">
          Dumpster Rental in <span className="text-primary">{place}</span>
        </h1>
        <p className="text-base md:text-lg max-w-2xl mx-auto mb-8 text-muted-foreground">
          See your local price in seconds, check the dumpster fits your driveway, and book online.
        </p>

        <QuoteForm />

        <p className="mt-10 text-sm text-muted-foreground">
          Not sure what size you need?{" "}
          <Link to="/size-helper" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
            <Ruler className="h-4 w-4" /> Use the size helper
          </Link>
        </p>
      </div>
    </section>
  );
};

export default HeroSection;

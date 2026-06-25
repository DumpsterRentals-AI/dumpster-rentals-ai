import QuoteForm from "@/components/QuoteForm";
import StepProgress from "@/components/StepProgress";
import TrustBar from "@/components/TrustBar";
import { useCity } from "@/context/CityContext";

const HeroSection = () => {
  const { city } = useCity();

  return (
    <section className="py-12 md:py-20 relative overflow-hidden bg-secondary-foreground">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 40%, hsl(156 59% 53% / 0.12), transparent)",
        }}
      />
      <div className="container mx-auto px-4 text-center relative z-10">
        <h1 className="text-3xl md:text-5xl font-bold mb-4 max-w-3xl mx-auto leading-tight text-primary">
          Rent a Dumpster in {city} — It's Easy!
        </h1>
        <p className="text-lg md:text-xl max-w-xl mx-auto mb-4 text-muted-foreground">
          See your price in seconds. Book online. We deliver.
        </p>
        <TrustBar className="mb-8" />

        <StepProgress
          steps={["Enter ZIP", "Pick Size", "Book Online"]}
          current={1}
          className="mb-10 max-w-lg mx-auto"
        />

        <QuoteForm />
      </div>
    </section>
  );
};

export default HeroSection;

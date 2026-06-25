import QuoteForm from "@/components/QuoteForm";
import { useCity } from "@/context/CityContext";

const HeroSection = () => {
  const { city } = useCity();

  return (
    <section className="py-16 md:py-24 relative overflow-hidden bg-secondary-foreground">
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 40%, hsl(156 59% 53% / 0.08), transparent)' }} />
      <div className="container mx-auto px-4 text-center relative z-10">
        <h1 className="text-3xl md:text-5xl font-bold mb-4 max-w-3xl mx-auto leading-tight text-primary">
          Rent the Right Dumpster in {city}, VA
        </h1>
        <p className="text-base md:text-lg max-w-2xl mx-auto mb-10 text-muted-foreground">
          A simpler path from quote to checkout request: choose debris, get size guidance,
          pick a dumpster, and send your reservation details in one flow.
        </p>

        <QuoteForm />
      </div>
    </section>
  );
};

export default HeroSection;

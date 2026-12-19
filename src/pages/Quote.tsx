import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Ruler } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuoteForm from "@/components/QuoteForm";
import { useCity } from "@/context/CityContext";

/** Where the home page's "Check Your Price" button lands: the quote form on a page of its own. */
const Quote = () => {
  const { city } = useCity();

  useEffect(() => {
    document.title = `Check Your Dumpster Price in ${city} | DumpsterRentals.AI`;
  }, [city]);

  // The button that leads here can sit below the fold on a phone: start at the top of the form.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="py-12 md:py-16 bg-hero">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-4xl font-extrabold mb-3 text-foreground">Check Your Price</h1>
          <p className="text-base md:text-lg max-w-2xl mx-auto mb-8 text-muted-foreground">
            Pick what you’re tossing and where it’s going. You’ll see all-inclusive local pricing right away.
          </p>

          <QuoteForm />

          <p className="mt-10 text-sm text-muted-foreground">
            Not sure what size you need?{" "}
            <Link
              to="/size-helper"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              <Ruler className="h-4 w-4" /> Use the size helper
            </Link>
          </p>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default Quote;

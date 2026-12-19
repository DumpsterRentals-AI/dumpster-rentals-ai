import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuoteForm from "@/components/QuoteForm";

/** Where the home page's "Check your price" button lands: the quote form on a page of its own. */
const Quote = () => {
  useEffect(() => {
    document.title = "Check Your Dumpster Price | DumpsterRentals.AI";
    // The home page button opens this page without a reload, so the scroll position carries over.
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="bg-hero py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl">
            <h1 className="text-3xl md:text-4xl font-bold leading-tight text-foreground">Check your price</h1>
            <p className="mt-3 text-base md:text-lg text-muted-foreground">
              Tell us what you're throwing away and where the dumpster is going. You'll see the price of each size we
              can deliver there.
            </p>
          </div>

          <div className="mt-8">
            <QuoteForm heading={null} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Quote;

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SizesSection from "@/components/SizesSection";
import QuoteForm from "@/components/QuoteForm";

const DumpsterSizes = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-16 md:py-24">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Dumpster Sizes</h1>
          <p className="text-muted-foreground text-lg">Find the perfect dumpster for your project.</p>
        </div>
        <div className="mb-16">
          <QuoteForm />
        </div>
      </div>
      <SizesSection />
      <Footer />
    </div>
  );
};

export default DumpsterSizes;

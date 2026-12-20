import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SizesSection from "@/components/SizesSection";

const DumpsterSizes = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <SizesSection headingLevel="h1" />
      <Footer />
    </div>
  );
};

export default DumpsterSizes;

import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import SizesSection from "@/components/SizesSection";
import ServiceAreaSection from "@/components/ServiceAreaSection";
import ReviewsSection from "@/components/ReviewsSection";
import CtaBanner from "@/components/CtaBanner";
import Footer from "@/components/Footer";
import { useCity } from "@/context/CityContext";
import LocalBusinessSchema from "@/components/LocalBusinessSchema";

const Index = () => {
  const { city } = useCity();

  useEffect(() => {
    document.title = `Dumpster Rental ${city} | DumpsterRentals.AI`;
  }, [city]);

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0">
      <LocalBusinessSchema />
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <SizesSection />
      <ServiceAreaSection />
      <ReviewsSection />
      <CtaBanner />
      <Footer />
    </div>
  );
};

export default Index;

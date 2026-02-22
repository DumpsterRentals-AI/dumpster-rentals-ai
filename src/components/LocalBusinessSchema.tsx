import { useCity } from "@/context/CityContext";

const LocalBusinessSchema = () => {
  const { city, state } = useCity();

  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "DumpsterRentals.AI",
    description: `Affordable dumpster rental services in ${city}, ${state}. Transparent pricing, no hidden fees, and fast delivery.`,
    url: typeof window !== "undefined" ? window.location.origin : "https://dumpsterrentals.ai",
    telephone: "(888) 555-1234",
    email: "support@dumpsterrentals.ai",
    address: {
      "@type": "PostalAddress",
      addressLocality: city,
      addressRegion: state,
      addressCountry: "US",
    },
    areaServed: {
      "@type": "Place",
      name: `${city}, ${state}`,
    },
    priceRange: "$$",
    openingHours: "Mo-Sa 07:00-18:00",
    sameAs: [],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
};

export default LocalBusinessSchema;

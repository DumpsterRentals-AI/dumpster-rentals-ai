import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuoteForm from "@/components/QuoteForm";
import { Building2, Home, HardHat, Store } from "lucide-react";

const jobTypes = [
  {
    label: "Construction Dumpsters", icon: HardHat,
    description: "Heavy-duty dumpsters built for job sites. Ideal for new builds, renovations, and demolition projects with mixed construction debris like lumber, drywall, metal, and concrete.",
    sizes: "20, 30, and 40-yard sizes available", popular: "30-Yard",
  },
  {
    label: "Residential Dumpsters", icon: Home,
    description: "Perfect for homeowners tackling cleanouts, decluttering, moving prep, or small renovation projects. Compact sizes fit easily in driveways without disrupting your neighborhood.",
    sizes: "10, 15, and 20-yard sizes available", popular: "15-Yard",
  },
  {
    label: "Roofing Job Dumpsters", icon: Building2,
    description: "Purpose-built for roofing tear-offs and replacements. Low sidewall height makes loading heavy shingles easy. Weight limits are optimized for dense roofing materials.",
    sizes: "10 and 20-yard sizes available", popular: "20-Yard",
  },
  {
    label: "Commercial Dumpsters", icon: Store,
    description: "Large-capacity dumpsters for commercial cleanouts, office renovations, retail buildouts, and property management. Flexible rental periods for ongoing projects.",
    sizes: "30 and 40-yard sizes available", popular: "40-Yard",
  },
];

const JobType = () => {
  const [active, setActive] = useState(0);
  const current = jobTypes[active];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Job Type</h1>
          <p className="text-muted-foreground text-lg">Find the right dumpster for your specific project.</p>
        </div>

        <div className="mb-16">
          <QuoteForm />
        </div>

        <div className="max-w-4xl mx-auto grid md:grid-cols-[240px_1fr] gap-6">
          <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
            {jobTypes.map((job, i) => (
              <button
                key={job.label}
                onClick={() => setActive(i)}
                className={`text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active === i ? "bg-primary text-background" : "text-muted-foreground hover:text-foreground hover:bg-card"
                }`}
              >
                {job.label}
              </button>
            ))}
          </div>
          <div className="bg-card border border-border rounded-xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
                <current.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground">{current.label}</h3>
            </div>
            <p className="text-muted-foreground leading-relaxed mb-4">{current.description}</p>
            <div className="flex flex-col sm:flex-row gap-4 text-sm">
              <div className="bg-background border border-border rounded-lg px-4 py-3 flex-1">
                <p className="text-muted-foreground mb-1">Available Sizes</p>
                <p className="text-foreground font-semibold">{current.sizes}</p>
              </div>
              <div className="bg-background border border-border rounded-lg px-4 py-3 flex-1">
                <p className="text-muted-foreground mb-1">Most Popular</p>
                <p className="text-primary font-semibold">{current.popular}</p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default JobType;

import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuoteForm from "@/components/QuoteForm";
import { Button } from "@/components/ui/button";
import { Home, Store, HardHat, Building2 } from "lucide-react";

const jobTypes = [
  {
    icon: Home, title: "Residential", project: "residential",
    desc: "Perfect for home cleanouts, garage purges, and estate cleanups. Easy online booking with next-day delivery available.",
  },
  {
    icon: Store, title: "Commercial", project: "commercial",
    desc: "Flexible scheduling and multiple dumpster options for businesses, retail, and office cleanouts.",
  },
  {
    icon: HardHat, title: "Construction", project: "construction",
    desc: "Heavy-duty dumpsters built for construction debris, concrete, and demolition waste.",
  },
  {
    icon: Building2, title: "Roofing", project: "roofing",
    desc: "Specialized dumpsters for shingle removal and roofing projects. Weight limits designed for heavy roofing materials.",
  },
];

const JobType = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">Dumpster Rentals for Every Job Type</h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">Whether it's a small home cleanout or a large commercial project, we have the right dumpster for you.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 mb-16">
          {jobTypes.map((job) => (
            <div key={job.title} className="bg-card border border-border rounded-xl p-6 md:p-8 flex flex-col">
              <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center mb-4">
                <job.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">{job.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed flex-1 mb-6">{job.desc}</p>
              <Link to={`/book?project=${job.project}`} className="w-full">
                <Button className="w-full text-primary-foreground font-bold">Book Now</Button>
              </Link>
            </div>
          ))}
        </div>

        <div className="mb-16">
          <QuoteForm />
        </div>

        <div className="rounded-xl bg-card border border-border p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <h3 className="text-xl font-bold text-foreground">Not sure which option is right for you?</h3>
          <Button className="text-primary-foreground font-bold px-8" asChild>
            <a href="#ai-advisor">Talk to Our AI</a>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default JobType;

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QuoteForm from "@/components/QuoteForm";
import { Button } from "@/components/ui/button";
import { Bot, Eye, Zap } from "lucide-react";

const whyCards = [
  { icon: Bot, title: "AI-Powered Pricing", desc: "No guesswork, no haggling. Our AI analyzes your project to deliver the most accurate price instantly." },
  { icon: Eye, title: "Full Transparency", desc: "See exactly what you pay upfront. No hidden fees for fuel, delivery, or pickup — ever." },
  { icon: Zap, title: "Fast & Reliable", desc: "Same-day and next-day delivery available. We show up when we say we will." },
];

const stats = [
  { value: "10,000+", label: "Orders Completed" },
  { value: "4.8/5", label: "Customer Rating" },
  { value: "20+", label: "States Served" },
  { value: "24/7", label: "Online Booking" },
];

const About = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-5xl">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">About DumpsterRentals.ai</h1>
          <p className="text-muted-foreground text-lg">We built a smarter way to rent a dumpster.</p>
        </div>

        {/* Our Story */}
        <div className="grid md:grid-cols-2 gap-10 items-center mb-20">
          <div>
            <h2 className="text-xl font-bold text-primary mb-4">Our Story</h2>
            <p className="text-muted-foreground leading-relaxed">
              We saw an industry stuck in the past — phone calls, unclear pricing, and hidden fees. So we built DumpsterRentals.ai to change that. Powered by AI, our platform delivers instant transparent quotes so you always know exactly what you're paying before you book.
            </p>
          </div>
          <div className="bg-card border border-border rounded-xl aspect-video flex items-center justify-center">
            <div className="text-center">
              <Bot className="h-16 w-16 text-primary mx-auto mb-3 opacity-60" />
              <p className="text-muted-foreground text-sm">AI-Powered Platform</p>
            </div>
          </div>
        </div>

        {/* Why We're Different */}
        <div className="mb-20">
          <h2 className="text-xl font-bold text-foreground text-center mb-8">Why We're Different</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {whyCards.map((c) => (
              <div key={c.title} className="bg-card border border-border rounded-xl p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center mx-auto mb-4">
                  <c.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-foreground font-semibold mb-2">{c.title}</h3>
                <p className="text-sm text-muted-foreground">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* By The Numbers */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-20">
          {stats.map((s) => (
            <div key={s.label} className="bg-card border border-border rounded-xl py-6 text-center">
              <p className="text-2xl font-bold text-primary">{s.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Mission */}
        <div className="text-center mb-20">
          <p className="text-xl md:text-2xl font-bold text-foreground leading-relaxed max-w-3xl mx-auto">
            "Our mission is simple — make dumpster rental as easy as ordering anything else online."
          </p>
        </div>

        {/* CTA Banner */}
        <div className="rounded-xl bg-card border border-border p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <h3 className="text-xl font-bold text-foreground">Ready to experience the difference?</h3>
          <a href="/#sizes">
            <Button className="text-primary-foreground font-bold px-8">Get AI Quote</Button>
          </a>
        </div>

        <div className="mt-16">
          <QuoteForm />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default About;

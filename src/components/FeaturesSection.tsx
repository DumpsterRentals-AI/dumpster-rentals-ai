import { Bot, CalendarCheck, DollarSign } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Bot,
    title: "AI-Powered Quotes",
    desc: "Our intelligent pricing engine analyzes your project details to deliver the most accurate quote instantly. No waiting, no guesswork.",
  },
  {
    icon: CalendarCheck,
    title: "Instant Online Booking",
    desc: "Book your dumpster in under 60 seconds. Choose your size, schedule delivery, and you're done — all from your phone or computer.",
  },
  {
    icon: DollarSign,
    title: "Transparent Flat-Rate Pricing",
    desc: "What you see is what you pay. Our flat-rate pricing means no surprise fees for fuel, delivery, or pickup — ever.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="how-it-works" className="bg-surface py-16 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">
          Why DumpsterRentals.ai?
        </h2>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {features.map((f) => (
            <Card key={f.title} className="bg-card border-0 shadow-sm">
              <CardContent className="pt-6 text-center">
                <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center mx-auto mb-4">
                  <f.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;

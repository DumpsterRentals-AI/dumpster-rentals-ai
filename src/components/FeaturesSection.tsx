import { Link } from "react-router-dom";
import { CalendarCheck, DollarSign, Ruler } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Ruler,
    title: "Size Helper",
    desc: "Tell us about the job and see the right size drawn to scale, then check it fits your driveway.",
    link: { to: "/size-helper", label: "Find my size" },
  },
  {
    icon: CalendarCheck,
    title: "Book Online",
    desc: "Check your ZIP, pick a delivery day, tell the driver where it goes and place your order in minutes.",
  },
  {
    icon: DollarSign,
    title: "Transparent Flat-Rate Pricing",
    desc: "What you see is what you pay. Our flat-rate pricing means no surprise fees for fuel, delivery, or pickup — ever.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="how-it-works" className="bg-background py-16 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-12 text-foreground">Why DumpsterRentals.AI?</h2>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {features.map((f) => (
            <Card key={f.title} className="bg-card border border-border shadow-sm">
              <CardContent className="pt-6 text-center">
                <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center mx-auto mb-4">
                  <f.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
                {f.link && (
                  <Link to={f.link.to} className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
                    {f.link.label} →
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;

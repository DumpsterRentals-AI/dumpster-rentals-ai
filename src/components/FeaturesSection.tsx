import { MapPin, MousePointerClick, Truck } from "lucide-react";

const steps = [
  {
    icon: MapPin,
    title: "Enter your ZIP",
    desc: "We instantly check if we deliver to your neighborhood.",
  },
  {
    icon: MousePointerClick,
    title: "Pick your size",
    desc: "See real prices. Tap the dumpster that fits your project.",
  },
  {
    icon: Truck,
    title: "Book online",
    desc: "Choose a delivery day, enter your address, and you're done.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="how-it-works" className="bg-surface py-16 md:py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-4xl font-bold text-primary mb-3">3 Easy Steps</h2>
          <p className="text-lg text-muted-foreground">No phone calls. No guessing. Just tap and book.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="bg-card rounded-3xl border-2 border-border p-6 text-center shadow-sm"
            >
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground text-xl font-bold">
                {index + 1}
              </div>
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent">
                <step.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-2">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-10">
          <a
            href="/#get-quote"
            className="inline-flex items-center justify-center rounded-2xl bg-primary px-8 py-4 text-lg font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Start Now — It's Free to Check
          </a>
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;

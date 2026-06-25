import { Bot, CalendarCheck, DollarSign } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
{
  icon: Bot,
  title: "Guided in One Flow",
  desc: "Start with debris and zip code, then move straight into AI guidance, size selection, and checkout request."
},
{
  icon: CalendarCheck,
  title: "Fewer Decisions",
  desc: "Recommended sizes, project notes, delivery timing, and placement details stay together so customers do not repeat themselves."
},
{
  icon: DollarSign,
  title: "Clear Payment Handoff",
  desc: "The checkout request explains when pricing is confirmed and avoids collecting payment before availability is verified."
}];


const FeaturesSection = () => {
  return (
    <section id="how-it-works" className="bg-surface py-16 md:py-20">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-12 text-primary">Why DumpsterRentals.AI?

        </h2>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {features.map((f) =>
          <Card key={f.title} className="bg-card border-0 shadow-sm">
              <CardContent className="pt-6 text-center">
                <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center mx-auto mb-4">
                  <f.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </section>);

};

export default FeaturesSection;
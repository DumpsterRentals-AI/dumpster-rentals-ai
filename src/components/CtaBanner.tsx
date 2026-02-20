import { Button } from "@/components/ui/button";
import { Phone } from "lucide-react";

const CtaBanner = () => {
  return (
    <section className="bg-surface py-14 border-y border-border">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
          Ready to Book? Our AI Finds You the Best Price.
        </h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button size="lg" className="gap-2 text-primary-foreground">
            <Phone className="h-4 w-4" />
            (888) 555-1234
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="border-primary text-primary hover:bg-primary/10 hover:text-primary"
          >
            Book Online Now
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CtaBanner;

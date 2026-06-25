import { Button } from "@/components/ui/button";
import { Mail } from "lucide-react";
import { business } from "@/config/business";

const CtaBanner = () => {
  return (
    <section className="bg-surface py-14 border-y border-border">
      <div className="container mx-auto px-4 text-center text-primary">
        <h2 className="text-2xl md:text-3xl font-bold mb-6 text-primary">
          Ready to Book? Our AI Finds You the Best Price.
        </h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button size="lg" className="gap-2 text-primary-foreground" asChild>
            <a href={`mailto:${business.mailto}`}>
              <Mail className="h-4 w-4" />
              {business.email}
            </a>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="border-primary text-primary hover:bg-primary/10 hover:text-primary"
            asChild
          >
            <a href="/contact">Book Online Now</a>
          </Button>
        </div>
      </div>
    </section>);

};

export default CtaBanner;
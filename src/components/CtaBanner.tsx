import { Button } from "@/components/ui/button";
import { Mail } from "lucide-react";
import { business } from "@/config/business";

const CtaBanner = () => {
  return (
    <section className="bg-surface py-14 border-y border-border">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-2xl md:text-3xl font-bold mb-6 text-foreground">
          Ready to Get Your Project Moving?
        </h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button size="lg" variant="cta" asChild>
            <a href="/size-helper">Find My Size</a>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="gap-2 border-primary text-primary hover:bg-secondary hover:text-primary"
            asChild
          >
            <a href={`mailto:${business.mailto}`}>
              <Mail className="h-4 w-4" />
              {business.email}
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CtaBanner;

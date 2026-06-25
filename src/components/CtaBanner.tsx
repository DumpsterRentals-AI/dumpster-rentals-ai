import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const CtaBanner = () => {
  return (
    <section className="bg-primary/10 py-14 md:py-16 border-y border-primary/20">
      <div className="container mx-auto px-4 text-center max-w-2xl">
        <h2 className="text-2xl md:text-4xl font-bold mb-3 text-foreground">
          Ready to Get Started?
        </h2>
        <p className="text-lg text-muted-foreground mb-8">
          Most people finish booking in under 3 minutes.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button size="lg" className="h-14 px-8 text-lg font-bold rounded-2xl w-full sm:w-auto" asChild>
            <Link to="/book">
              Book a Dumpster
              <ArrowRight className="h-5 w-5 ml-2" />
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-14 px-8 text-lg font-bold rounded-2xl border-2 w-full sm:w-auto"
            asChild
          >
            <a href="/#get-quote">Check My Price First</a>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CtaBanner;

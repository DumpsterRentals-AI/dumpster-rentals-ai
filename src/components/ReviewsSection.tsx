import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Star, ChevronLeft, ChevronRight } from "lucide-react";

const reviews = [
  {
    name: "Sarah M.",
    location: "Dallas, TX",
    rating: 5,
    text: "Easiest dumpster rental I've ever booked. The AI quote was spot-on, and there were zero hidden fees. Will definitely use again!",
  },
  {
    name: "James T.",
    location: "Atlanta, GA",
    rating: 5,
    text: "I compared prices from 3 other companies and DumpsterRentals.ai beat them all. Plus, delivery was right on time. Highly recommend.",
  },
  {
    name: "Linda K.",
    location: "Phoenix, AZ",
    rating: 4,
    text: "Great service and transparent pricing. The online booking was super simple. Only wish they had more size options for tiny cleanouts.",
  },
];

const ReviewsSection = () => {
  const [current, setCurrent] = useState(0);

  const prev = () => setCurrent((c) => (c === 0 ? reviews.length - 1 : c - 1));
  const next = () => setCurrent((c) => (c === reviews.length - 1 ? 0 : c + 1));

  return (
    <section className="bg-surface py-16 md:py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
            Customer Reviews
          </h2>
          <div className="flex items-center justify-center gap-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-5 w-5 fill-primary text-primary" />
              ))}
            </div>
            <span className="font-bold text-foreground">4.8/5</span>
            <span className="text-sm text-muted-foreground">Overall Rating</span>
          </div>
        </div>

        {/* Mobile carousel */}
        <div className="md:hidden max-w-md mx-auto">
          <Card className="bg-card border-0 shadow-sm">
            <CardContent className="pt-6">
              <div className="flex mb-2">
                {[...Array(reviews[current].rating)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                ))}
              </div>
              <p className="text-sm text-foreground mb-4 italic">"{reviews[current].text}"</p>
              <p className="text-sm font-semibold text-foreground">{reviews[current].name}</p>
              <p className="text-xs text-muted-foreground">{reviews[current].location}</p>
            </CardContent>
          </Card>
          <div className="flex justify-center gap-4 mt-4">
            <Button variant="outline" size="icon" onClick={prev}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={next}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Desktop grid */}
        <div className="hidden md:grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {reviews.map((r) => (
            <Card key={r.name} className="bg-card border-0 shadow-sm">
              <CardContent className="pt-6">
                <div className="flex mb-2">
                  {[...Array(r.rating)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                  ))}
                </div>
                <p className="text-sm text-foreground mb-4 italic">"{r.text}"</p>
                <p className="text-sm font-semibold text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.location}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ReviewsSection;

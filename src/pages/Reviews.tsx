import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Star } from "lucide-react";

const reviews = [
  { stars: 5, text: "Ordered online in minutes and the dumpster showed up the next morning. Easiest rental experience I've ever had.", name: "Jason M.", date: "Jan 12, 2025" },
  { stars: 5, text: "Great price for our kitchen remodel. No hidden fees and the driver placed it exactly where we needed it.", name: "Sarah T.", date: "Feb 3, 2025" },
  { stars: 4, text: "Solid service overall. Dumpster was clean and pickup was on time. Would use again for our next project.", name: "Mike R.", date: "Dec 18, 2024" },
  { stars: 5, text: "We've used them three times now for different job sites. Consistent pricing and reliable delivery every time.", name: "Carlos D.", date: "Mar 7, 2025" },
  { stars: 5, text: "The AI quote tool was surprisingly accurate. Got a price in seconds and booked without even making a phone call.", name: "Emily W.", date: "Jan 28, 2025" },
  { stars: 4, text: "Good value for a 20-yard. Only reason for 4 stars is I wish they had weekend delivery in my area.", name: "David L.", date: "Feb 15, 2025" },
  { stars: 5, text: "Needed a last-minute dumpster for a roofing job. They delivered same-day. Lifesaver.", name: "Tom H.", date: "Nov 5, 2024" },
  { stars: 5, text: "Transparent pricing is what sold me. The final bill matched the quote exactly — no surprises.", name: "Angela K.", date: "Mar 20, 2025" },
  { stars: 4, text: "Rented a 30-yard for a full basement cleanout. Plenty of space and the rental period was generous.", name: "Brian S.", date: "Feb 22, 2025" },
];

const breakdown = [
  { stars: 5, pct: 78 },
  { stars: 4, pct: 15 },
  { stars: 3, pct: 4 },
  { stars: 2, pct: 2 },
  { stars: 1, pct: 1 },
];

const Stars = ({ count }: { count: number }) => (
  <div className="flex gap-0.5">
    {Array.from({ length: 5 }).map((_, i) => (
      <Star key={i} className={`h-4 w-4 ${i < count ? "text-primary fill-primary" : "text-border"}`} />
    ))}
  </div>
);

const Reviews = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">What Our Customers Are Saying</h1>
          <p className="text-muted-foreground text-lg mb-4">Real reviews from real customers.</p>
          <div className="inline-flex items-center gap-2 bg-card border border-border rounded-full px-5 py-2">
            <Stars count={5} />
            <span className="text-foreground font-bold">4.8/5</span>
            <span className="text-muted-foreground text-sm">from 700+ reviews</span>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto my-10">
          {[
            { label: "Rating", value: "4.8/5" },
            { label: "Reviews", value: "700+" },
            { label: "Would Recommend", value: "98%" },
          ].map((s) => (
            <div key={s.label} className="text-center bg-card border border-border rounded-xl py-4">
              <p className="text-xl font-bold text-primary">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Reviews Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-16">
          {reviews.map((r, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-5 flex flex-col">
              <Stars count={r.stars} />
              <p className="text-sm text-muted-foreground mt-3 flex-1 leading-relaxed">{r.text}</p>
              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">{r.name}</span>
                <span className="text-xs text-muted-foreground">{r.date}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Breakdown */}
        <div className="max-w-md mx-auto mb-16">
          <h3 className="text-lg font-bold text-foreground mb-4 text-center">Rating Breakdown</h3>
          <div className="space-y-2">
            {breakdown.map((b) => (
              <div key={b.stars} className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground w-12">{b.stars} star</span>
                <div className="flex-1 h-3 bg-card border border-border rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${b.pct}%` }} />
                </div>
                <span className="text-sm text-muted-foreground w-10 text-right">{b.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Banner */}
        <div className="rounded-xl bg-card border border-border p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <h3 className="text-xl font-bold text-foreground">Join hundreds of satisfied customers.</h3>
          <a href="/#sizes">
            <Button className="text-primary-foreground font-bold px-8">Get Your Quote Now</Button>
          </a>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Reviews;

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";

const categories = ["All", "How-To", "Sizing Guides", "Permits", "Industry News", "Recycling & Disposal"];

const featured = {
  category: "Sizing Guides",
  title: "The Ultimate Guide to Dumpster Sizes: 10 vs 15 vs 20 vs 30 vs 40 Yard",
  excerpt: "Not sure which dumpster size you need? This comprehensive guide breaks down every option by project type, dimensions, weight limits, and cost — so you can order with confidence.",
  date: "Mar 25, 2025",
  readTime: "8 min read",
};

const posts = [
  { category: "Sizing Guides", title: "How to Choose the Right Dumpster Size for Your Project", excerpt: "Picking the wrong size costs time and money. Here's how to get it right the first time.", date: "Mar 18, 2025", readTime: "5 min read" },
  { category: "Permits", title: "Do You Need a Permit for a Dumpster? State by State Guide", excerpt: "Permit rules vary by city and state. We break down what you need to know before your dumpster arrives.", date: "Mar 10, 2025", readTime: "6 min read" },
  { category: "Recycling & Disposal", title: "10 Things You Can't Throw in a Dumpster", excerpt: "Hazardous materials, electronics, and more — here's what's off-limits and where to take it instead.", date: "Feb 28, 2025", readTime: "4 min read" },
  { category: "Industry News", title: "How AI is Changing the Dumpster Rental Industry", excerpt: "From instant pricing to route optimization, artificial intelligence is transforming waste management.", date: "Feb 20, 2025", readTime: "7 min read" },
  { category: "How-To", title: "Spring Cleaning Checklist: What to Keep vs Toss", excerpt: "Declutter like a pro with our room-by-room spring cleaning guide and disposal tips.", date: "Feb 12, 2025", readTime: "5 min read" },
  { category: "How-To", title: "How to Maximize Space in Your Roll-Off Dumpster", excerpt: "Load smarter, not harder. These packing tips help you fit more and avoid needing a second haul.", date: "Feb 5, 2025", readTime: "4 min read" },
];

const Blog = () => {
  const [active, setActive] = useState("All");

  const filtered = active === "All" ? posts : posts.filter((p) => p.category === active);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-16 md:py-24 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">The DumpsterRentals.ai Blog</h1>
          <p className="text-muted-foreground text-lg">Tips, guides, and resources for your next project.</p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-2 justify-center mb-12">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActive(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                active === cat
                  ? "bg-primary text-background"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Featured Post */}
        <div className="bg-card border border-border rounded-xl p-6 md:p-8 mb-12">
          <span className="inline-block bg-primary/15 text-primary text-xs font-semibold px-3 py-1 rounded-full mb-3">
            {featured.category}
          </span>
          <h2 className="text-xl md:text-2xl font-bold text-foreground mb-3">{featured.title}</h2>
          <p className="text-muted-foreground mb-4 max-w-3xl">{featured.excerpt}</p>
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted-foreground">{featured.date}</span>
            <span className="text-xs text-muted-foreground">{featured.readTime}</span>
            <Button size="sm" className="text-primary-foreground font-bold ml-auto" disabled>Coming Soon</Button>
          </div>
        </div>

        {/* Blog Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
          {filtered.map((post, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-5 flex flex-col">
              <span className="inline-block bg-primary/15 text-primary text-xs font-semibold px-3 py-1 rounded-full mb-3 self-start">
                {post.category}
              </span>
              <h3 className="text-foreground font-bold mb-2 leading-snug">{post.title}</h3>
              <p className="text-sm text-muted-foreground flex-1 mb-4">{post.excerpt}</p>
              <div className="flex items-center justify-between pt-3 border-t border-border">
                <div className="flex gap-3 text-xs text-muted-foreground">
                  <span>{post.date}</span>
                  <span>{post.readTime}</span>
                </div>
                <Button variant="ghost" size="sm" className="text-primary text-xs font-semibold px-0 hover:text-primary/80" disabled>
                  Coming Soon
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        <div className="flex justify-center gap-3">
          <Button variant="outline" className="border-border text-muted-foreground hover:text-foreground" disabled>← Previous</Button>
          <Button variant="outline" className="border-border text-muted-foreground hover:text-foreground" disabled>Next →</Button>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Blog;

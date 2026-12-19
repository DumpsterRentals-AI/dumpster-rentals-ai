import { business } from "@/config/business";

const Footer = () => {
  return (
    <footer id="contact" className="bg-footer-bg py-12">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-3 gap-8 text-muted-foreground">
          <div className="text-primary">
            <h3 className="text-lg font-bold text-foreground mb-3">DumpsterRentals.AI</h3>
            <p className="text-sm text-muted-foreground">Dumpster rental with live local pricing, a size helper that draws it to scale, and online booking.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-foreground">Quick Links</h4>
            <div className="flex flex-col gap-2 text-sm">
              <a href="/how-it-works" className="transition-colors text-primary hover:underline">
                How it Works
              </a>
              <a href="/size-helper" className="transition-colors text-primary hover:underline">
                Size Helper
              </a>
              <a href="/dumpster-sizes" className="transition-colors text-primary hover:underline">
                Dumpster Sizes
              </a>
              <a href="/dumpster-prices" className="transition-colors text-primary hover:underline">
                Dumpster Prices
              </a>
              <a href="/job-type" className="transition-colors text-primary hover:underline">
                Job Type
              </a>
              <a href="/faqs" className="transition-colors text-primary hover:underline">
                FAQs
              </a>
              <a href="/contact" className="transition-colors text-primary hover:underline">
                Contact
              </a>
            </div>
          </div>
          <div className="text-primary">
            <h4 className="font-semibold mb-3 text-foreground">Contact Us</h4>
            <p className="text-sm">
              Email:{" "}
              <a href={`mailto:${business.mailto}`} className="hover:underline">
                {business.email}
              </a>
            </p>
          </div>
        </div>
        <div className="border-t border-border mt-8 pt-6 text-center text-sm text-muted-foreground">
          © 2025 DumpsterRentals.AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;

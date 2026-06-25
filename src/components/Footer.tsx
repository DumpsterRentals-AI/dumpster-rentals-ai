import { business } from "@/config/business";

const Footer = () => {
  return (
    <footer id="contact" className="bg-footer-bg py-12">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-3 gap-8 text-muted-foreground">
          <div className="text-primary">
            <h3 className="text-lg font-bold text-primary mb-3">DumpsterRentals.AI</h3>
            <p className="text-sm">AI-guided dumpster quote planning with transparent local pricing and practical disposal guidance.</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-primary">Quick Links</h4>
            <div className="flex flex-col gap-2 text-sm">
              <a href="/dumpster-sizes" className="transition-colors text-primary">
                Dumpster Sizes
              </a>
              <a href="/job-type" className="transition-colors text-primary">
                Job Type
              </a>
              <a href="/faqs" className="transition-colors text-primary">
                FAQs
              </a>
              <a href="/contact" className="transition-colors text-primary">
                Contact
              </a>
            </div>
          </div>
          <div className="text-primary">
            <h4 className="font-semibold mb-3 text-primary">Contact Us</h4>
            <p className="text-sm">
              Email:{" "}
              <a href={`mailto:${business.mailto}`} className="hover:underline">
                {business.email}
              </a>
            </p>
          </div>
        </div>
        <div className="border-t border-border mt-8 pt-6 text-center text-sm text-secondary-foreground">
          © 2025 DumpsterRentals.AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;

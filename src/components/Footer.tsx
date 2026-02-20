const Footer = () => {
  return (
    <footer id="contact" className="bg-footer-bg py-12">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-3 gap-8 text-muted-foreground">
          <div>
            <h3 className="text-lg font-bold text-primary mb-3">DumpsterRentals.AI</h3>
            <p className="text-sm">AI-powered dumpster rental with transparent pricing and instant online booking.</p>
          </div>
          <div>
            <h4 className="font-semibold text-foreground mb-3">Quick Links</h4>
            <div className="flex flex-col gap-2 text-sm">
              <a href="#sizes" className="hover:text-primary transition-colors">
                Dumpster Sizes
              </a>
              <a href="#how-it-works" className="hover:text-primary transition-colors">
                How It Works
              </a>
              <a href="#faqs" className="hover:text-primary transition-colors">
                FAQs
              </a>
              <a href="#contact" className="hover:text-primary transition-colors">
                Contact
              </a>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-foreground mb-3">Contact Us</h4>
            <p className="text-sm">Phone: (888) 555-1234</p>
            <p className="text-sm">Email: info@dumpsterrentals.ai</p>
            <div className="flex gap-3 mt-4">
              <span className="text-xl cursor-pointer hover:text-primary">📘</span>
              <span className="text-xl cursor-pointer hover:text-primary">🐦</span>
              <span className="text-xl cursor-pointer hover:text-primary">📸</span>
            </div>
          </div>
        </div>
        <div className="border-t border-border mt-8 pt-6 text-center text-muted-foreground text-sm">
          © 2025 DumpsterRentals.AI. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;

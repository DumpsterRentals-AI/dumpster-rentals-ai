import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Menu, Mail } from "lucide-react";
import { business } from "@/config/business";

const navLinks = [
  { label: "Check Your Price", href: "/quote" },
  { label: "Size Helper", href: "/size-helper" },
  { label: "Dumpster Sizes", href: "/dumpster-sizes" },
  { label: "Job Type", href: "/job-type" },
  { label: "FAQs", href: "/faqs" },
  { label: "Contact", href: "/contact" },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-background border-b border-border">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <a href="/" className="text-xl font-bold text-primary">
          DumpsterRentals.AI
        </a>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-foreground hover:text-primary transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <a href="/contact">Get Support</a>
          </Button>
          <Button size="sm" className="gap-2" asChild>
            <a href={`mailto:${business.mailto}`}>
              <Mail className="h-4 w-4" />
              {business.email}
            </a>
          </Button>
        </div>

        {/* Mobile nav */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right">
            <SheetTitle className="text-primary font-bold">DumpsterRentals.ai</SheetTitle>
            <nav className="flex flex-col gap-4 mt-6">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="text-base font-medium text-foreground hover:text-primary"
                >
                  {link.label}
                </a>
              ))}
              <Button variant="outline" className="mt-4" asChild>
                <a href="/contact" onClick={() => setOpen(false)}>
                  Get Support
                </a>
              </Button>
              <Button className="gap-2" asChild>
                <a href={`mailto:${business.mailto}`}>
                  <Mail className="h-4 w-4" />
                  {business.email}
                </a>
              </Button>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
};

export default Navbar;

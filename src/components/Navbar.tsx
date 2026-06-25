import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Menu, HelpCircle } from "lucide-react";

const navLinks = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Sizes", href: "/dumpster-sizes" },
  { label: "Help", href: "/faqs" },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
      <div className="container mx-auto flex items-center justify-between h-16 px-4 gap-3">
        <a href="/" className="text-lg sm:text-xl font-bold text-primary shrink-0">
          DumpsterRentals.AI
        </a>

        <nav className="hidden md:flex items-center gap-5">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-foreground hover:text-primary transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button size="lg" className="font-bold rounded-xl h-11 px-5 hidden sm:inline-flex" asChild>
            <Link to="/book">Book a Dumpster</Link>
          </Button>
          <Button size="sm" className="font-bold rounded-xl sm:hidden" asChild>
            <Link to="/book">Book</Link>
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="outline" size="icon" className="rounded-xl">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <SheetTitle className="text-primary font-bold text-left">Menu</SheetTitle>
              <nav className="flex flex-col gap-2 mt-8">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="text-lg font-semibold text-foreground hover:text-primary py-3 border-b border-border"
                  >
                    {link.label}
                  </a>
                ))}
                <a
                  href="/contact"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 text-base text-muted-foreground py-3"
                >
                  <HelpCircle className="h-4 w-4" />
                  Contact Us
                </a>
                <Button className="mt-4 h-12 text-base font-bold rounded-xl" asChild>
                  <Link to="/book" onClick={() => setOpen(false)}>
                    Book a Dumpster
                  </Link>
                </Button>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

import { useRef, useState } from "react";
import * as NavMenu from "@radix-ui/react-navigation-menu";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { ChevronDown, Menu, Mail } from "lucide-react";
import { business } from "@/config/business";
import { cn } from "@/lib/utils";

type NavLink = { label: string; href: string };
/** A menu entry that opens a list of pages instead of going to one. */
type NavGroup = { label: string; links: NavLink[] };
type NavEntry = NavLink | NavGroup;

const isGroup = (entry: NavEntry): entry is NavGroup => "links" in entry;

const navEntries: NavEntry[] = [
  { label: "Check Your Price", href: "/quote" },
  { label: "Size Helper", href: "/size-helper" },
  {
    label: "Temporary Rentals",
    links: [
      { label: "How it Works", href: "/how-it-works" },
      { label: "Roll Off Dumpster Sizes", href: "/dumpster-sizes" },
      { label: "Roll Off Dumpster Prices", href: "/dumpster-prices" },
    ],
  },
  { label: "Job Type", href: "/job-type" },
  { label: "FAQs", href: "/faqs" },
  { label: "Contact", href: "/contact" },
];

/** True when `href` is the page being shown, or a page under it. */
const isCurrent = (href: string, pathname: string) => pathname === href || pathname.startsWith(`${href}/`);

const linkClass = "whitespace-nowrap text-sm font-medium text-foreground hover:text-primary transition-colors";
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

const Navbar = () => {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState("");
  // How the menu button was last pressed, so a mouse click on a menu the
  // pointer has already opened by hovering doesn't shut it again.
  const lastPointer = useRef("");
  const pathname = typeof window === "undefined" ? "" : window.location.pathname;

  return (
    <header className="sticky top-0 z-50 bg-background border-b border-border">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <a href="/" className="text-xl font-bold text-primary">
          DumpsterRentals.AI
        </a>

        {/* Desktop nav */}
        <NavMenu.Root
          aria-label="Main"
          // Radix wraps the list in a div of its own; it has to fill the bar too,
          // or the open menu's tab can't run the bar's full height.
          className="hidden lg:block h-full [&>div]:h-full"
          value={openGroup}
          onValueChange={setOpenGroup}
          delayDuration={80}
        >
          <NavMenu.List className="flex h-full items-center gap-5 xl:gap-6">
            {navEntries.map((entry) =>
              isGroup(entry) ? (
                <NavMenu.Item key={entry.label} value={entry.label} className="relative h-full">
                  <NavMenu.Trigger
                    onPointerDown={(event) => {
                      lastPointer.current = event.pointerType;
                    }}
                    onKeyDown={() => {
                      lastPointer.current = "";
                    }}
                    onClick={(event) => {
                      const open = openGroup === entry.label;
                      if (open && event.detail > 0 && lastPointer.current === "mouse") event.preventDefault();
                    }}
                    className={cn(
                      "group -mx-3 flex h-full items-center gap-1.5 whitespace-nowrap px-3 text-sm font-medium transition-colors",
                      "hover:text-primary data-[state=open]:bg-primary data-[state=open]:text-primary-foreground",
                      entry.links.some((link) => isCurrent(link.href, pathname)) ? "text-primary" : "text-foreground",
                      focusRing,
                      "data-[state=open]:focus-visible:ring-primary-foreground",
                    )}
                  >
                    {entry.label}
                    <ChevronDown
                      aria-hidden="true"
                      className="h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
                    />
                  </NavMenu.Trigger>
                  <NavMenu.Content
                    className={cn(
                      "absolute -left-3 top-full w-72 rounded-b-lg border border-border bg-popover shadow-lg",
                      "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1",
                      "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none",
                    )}
                  >
                    {/* The notch that ties the list to its button. */}
                    <span aria-hidden="true" className="absolute -top-1.5 left-8 h-3 w-3 rotate-45 bg-popover" />
                    <ul className="relative px-5 py-1.5">
                      {entry.links.map((link) => (
                        <li key={link.href} className="border-b border-border last:border-b-0">
                          <NavMenu.Link
                            href={link.href}
                            active={isCurrent(link.href, pathname)}
                            className={cn(
                              "-mx-2 block rounded-sm px-2 py-3.5 text-[15px] font-semibold text-foreground transition-colors",
                              "hover:text-primary data-[active]:text-primary",
                              focusRing,
                            )}
                          >
                            {link.label}
                          </NavMenu.Link>
                        </li>
                      ))}
                    </ul>
                  </NavMenu.Content>
                </NavMenu.Item>
              ) : (
                <NavMenu.Item key={entry.href}>
                  <NavMenu.Link href={entry.href} className={linkClass}>
                    {entry.label}
                  </NavMenu.Link>
                </NavMenu.Item>
              ),
            )}
          </NavMenu.List>
        </NavMenu.Root>

        {/* Below the widest screens the address is dropped from the button so the bar fits. */}
        <div className="hidden lg:flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <a href="/contact">Get Support</a>
          </Button>
          <Button size="sm" className="gap-2" asChild>
            <a href={`mailto:${business.mailto}`} aria-label={`Email ${business.email}`}>
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xl:inline">{business.email}</span>
            </a>
          </Button>
        </div>

        {/* Mobile nav */}
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild className="lg:hidden">
            <Button variant="ghost" size="icon" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="overflow-y-auto">
            <SheetTitle className="text-primary font-bold">DumpsterRentals.ai</SheetTitle>
            <nav aria-label="Main" className="flex flex-col gap-4 mt-6">
              {navEntries.map((entry) =>
                isGroup(entry) ? (
                  <div key={entry.label} role="group" aria-labelledby="mobile-nav-rentals">
                    <p id="mobile-nav-rentals" className="text-sm font-semibold text-muted-foreground">
                      {entry.label}
                    </p>
                    <div className="mt-3 flex flex-col gap-3 border-l-2 border-primary/30 pl-4">
                      {entry.links.map((link) => (
                        <a
                          key={link.href}
                          href={link.href}
                          onClick={() => setSheetOpen(false)}
                          aria-current={isCurrent(link.href, pathname) ? "page" : undefined}
                          className="text-base font-medium text-foreground hover:text-primary"
                        >
                          {link.label}
                        </a>
                      ))}
                    </div>
                  </div>
                ) : (
                  <a
                    key={entry.href}
                    href={entry.href}
                    onClick={() => setSheetOpen(false)}
                    className="text-base font-medium text-foreground hover:text-primary"
                  >
                    {entry.label}
                  </a>
                ),
              )}
              <Button variant="outline" className="mt-4" asChild>
                <a href="/contact" onClick={() => setSheetOpen(false)}>
                  Get Support
                </a>
              </Button>
              {/* The full address is wider than the panel on a phone, so the button names the action instead. */}
              <Button className="gap-2" asChild>
                <a href={`mailto:${business.mailto}`} aria-label={`Email ${business.email}`}>
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Email us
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

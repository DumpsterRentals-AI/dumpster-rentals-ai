import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

/** Sticky mobile CTA — persistent primary action increases funnel completion on small screens. */
const StickyMobileCta = () => {
  const [visible, setVisible] = useState(false);
  const location = useLocation();
  const hiddenOnBook = location.pathname === "/book";

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible || hiddenOnBook) return null;

  const isHome = location.pathname === "/";
  const href = isHome ? "/#get-quote" : "/book";
  const label = isHome ? "See My Price" : "Book a Dumpster";

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-background/95 backdrop-blur border-t border-border md:hidden">
      <Button size="lg" className="w-full h-13 text-base font-bold rounded-2xl shadow-lg" asChild>
        <Link to={href}>
          {label}
          <ArrowRight className="h-5 w-5 ml-2" />
        </Link>
      </Button>
    </div>
  );
};

export default StickyMobileCta;

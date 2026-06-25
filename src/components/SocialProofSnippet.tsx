import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type SocialProofSnippetProps = {
  className?: string;
};

/** Social proof near CTAs lifts conversion (Cialdini; meta-analyses on e-commerce trust). */
const SocialProofSnippet = ({ className }: SocialProofSnippetProps) => (
  <div
    className={cn(
      "flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 text-sm text-muted-foreground",
      className
    )}
  >
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="h-4 w-4 fill-primary text-primary" />
      ))}
      <span className="ml-1 font-bold text-foreground">4.8</span>
    </div>
    <span className="hidden sm:inline text-border">|</span>
    <p className="text-center sm:text-left italic">
      "Clear pricing and super easy to book online."
      <span className="not-italic font-semibold text-foreground"> — Sarah M., Leesburg</span>
    </p>
  </div>
);

export default SocialProofSnippet;

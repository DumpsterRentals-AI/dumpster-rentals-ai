import { ShieldCheck, BadgeDollarSign, Truck } from "lucide-react";
import { cn } from "@/lib/utils";

const signals = [
  { icon: BadgeDollarSign, text: "All-in price shown upfront" },
  { icon: ShieldCheck, text: "No payment until we confirm" },
  { icon: Truck, text: "Local delivery & pickup included" },
];

type TrustBarProps = {
  className?: string;
  compact?: boolean;
};

/** Reduces checkout anxiety (Baymard: transparent pricing + trust cues cut abandonment). */
const TrustBar = ({ className, compact }: TrustBarProps) => (
  <div
    className={cn(
      "flex flex-wrap items-center justify-center gap-x-6 gap-y-2",
      compact ? "text-xs" : "text-sm",
      className
    )}
  >
    {signals.map(({ icon: Icon, text }) => (
      <span
        key={text}
        className="inline-flex items-center gap-1.5 text-muted-foreground font-medium"
      >
        <Icon className="h-4 w-4 text-primary shrink-0" />
        {text}
      </span>
    ))}
  </div>
);

export default TrustBar;

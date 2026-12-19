import { Check, Hammer, Leaf, Trash2, Weight, type LucideIcon } from "lucide-react";
import { WASTE_TYPES, type WasteType } from "@/lib/debris-types";

const ICONS: Record<WasteType, LucideIcon> = {
  "Mixed Household Trash": Trash2,
  "Construction Debris": Hammer,
  "Yard Waste": Leaf,
  "Heavy Stuff": Weight,
};

type Props = {
  selected: string[];
  onToggle: (name: string) => void;
  className?: string;
};

/**
 * Waste types as large tap targets, four in one row (two by two on a phone): a rounded square each, with an icon, the
 * name and a line saying what belongs in it. More than one can be picked.
 * Icons are always black, selected or not.
 */
const WasteTypePicker = ({ selected, onToggle, className = "" }: Props) => (
  <div className={`grid grid-cols-2 sm:grid-cols-4 gap-3 ${className}`} role="group" aria-label="Waste type">
    {WASTE_TYPES.map(({ name, tip }) => {
      const on = selected.includes(name);
      const Icon = ICONS[name];
      return (
        <button
          key={name}
          type="button"
          aria-pressed={on}
          onClick={() => onToggle(name)}
          className={`relative flex min-h-[8.5rem] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-4 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
            on ? "border-primary bg-accent" : "border-border bg-card hover:border-primary/50"
          }`}
        >
          {on && (
            <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground">
              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            </span>
          )}
          <Icon className="h-9 w-9 text-black" strokeWidth={1.75} aria-hidden="true" />
          <span className="text-sm font-semibold leading-tight text-foreground">{name}</span>
          <span className="text-xs leading-snug text-muted-foreground">{tip}</span>
        </button>
      );
    })}
  </div>
);

export default WasteTypePicker;

import { cn } from "@/lib/utils";

type ChoiceCardProps = {
  selected?: boolean;
  onClick?: () => void;
  title: string;
  subtitle?: string;
  emoji?: string;
  badge?: string;
  className?: string;
  children?: React.ReactNode;
};

const ChoiceCard = ({
  selected,
  onClick,
  title,
  subtitle,
  emoji,
  badge,
  className,
  children,
}: ChoiceCardProps) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "relative w-full rounded-2xl border-2 p-4 sm:p-5 text-left transition-all hover:shadow-md active:scale-[0.98]",
      selected
        ? "border-primary bg-primary/10 shadow-sm ring-2 ring-primary/20"
        : "border-border bg-card hover:border-primary/50",
      className
    )}
  >
    {badge ? (
      <span className="absolute -top-2.5 right-3 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
        {badge}
      </span>
    ) : null}
    <div className="flex items-start gap-3">
      {emoji ? <span className="text-3xl sm:text-4xl leading-none">{emoji}</span> : null}
      <div className="flex-1 min-w-0">
        <p className="text-base sm:text-lg font-bold text-foreground">{title}</p>
        {subtitle ? <p className="text-sm text-muted-foreground mt-1">{subtitle}</p> : null}
        {children}
      </div>
    </div>
  </button>
);

export default ChoiceCard;

import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

type StepProgressProps = {
  steps: string[];
  current: number;
  className?: string;
};

const StepProgress = ({ steps, current, className }: StepProgressProps) => (
  <div className={cn("flex items-center justify-center gap-2 sm:gap-4", className)}>
    {steps.map((label, index) => {
      const stepNumber = index + 1;
      const isActive = stepNumber === current;
      const isComplete = stepNumber < current;

      return (
        <div key={label} className="flex items-center gap-2 sm:gap-4">
          <div className="flex flex-col items-center gap-1.5 min-w-[72px] sm:min-w-[88px]">
            <div
              className={cn(
                "flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 text-sm sm:text-base font-bold transition-colors",
                isComplete && "border-primary bg-primary text-primary-foreground",
                isActive && "border-primary bg-primary/15 text-primary scale-110",
                !isActive && !isComplete && "border-border bg-background text-muted-foreground"
              )}
            >
              {isComplete ? <Check className="h-5 w-5" /> : stepNumber}
            </div>
            <span
              className={cn(
                "text-[11px] sm:text-xs font-semibold text-center leading-tight",
                isActive || isComplete ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          </div>
          {index < steps.length - 1 && (
            <div
              className={cn(
                "hidden sm:block h-0.5 w-8 md:w-12 rounded-full mb-5",
                stepNumber < current ? "bg-primary" : "bg-border"
              )}
            />
          )}
        </div>
      );
    })}
  </div>
);

export default StepProgress;

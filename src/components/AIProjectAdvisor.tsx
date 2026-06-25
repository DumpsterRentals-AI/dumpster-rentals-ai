import { useState } from "react";
import { Bot, CheckCircle, Loader2, Sparkles, TriangleAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AdvisorResponse,
  QuoteOption,
  buildFallbackAdvisor,
} from "@/lib/aiAdvisor";
import { toast } from "sonner";

type AIProjectAdvisorProps = {
  zipCode: string;
  wasteTypes: string[];
  quoteOptions?: QuoteOption[];
  selectedSize?: number | null;
  onSelectSize?: (sizeYards: number, estimatedPrice?: number) => void;
};

const projectTypes = [
  { value: "cleanout", label: "Home cleanout" },
  { value: "remodel", label: "Remodel or renovation" },
  { value: "construction", label: "Construction debris" },
  { value: "roofing", label: "Roofing shingles" },
  { value: "yard", label: "Yard waste" },
  { value: "concrete", label: "Concrete, brick, or dirt" },
];

const timelines = [
  { value: "same-day", label: "Same day" },
  { value: "this-week", label: "This week" },
  { value: "flexible", label: "Flexible" },
];

const hasReadyInputs = (zipCode: string, wasteTypes: string[]) => /^\d{5}$/.test(zipCode) && wasteTypes.length > 0;

const AIProjectAdvisor = ({ zipCode, wasteTypes, quoteOptions, selectedSize, onSelectSize }: AIProjectAdvisorProps) => {
  const [projectType, setProjectType] = useState("cleanout");
  const [timeline, setTimeline] = useState("this-week");
  const [projectNotes, setProjectNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [advisor, setAdvisor] = useState<AdvisorResponse | null>(null);

  const ready = hasReadyInputs(zipCode, wasteTypes);

  const handleGenerate = async () => {
    const input = {
      zipCode,
      wasteTypes,
      projectType,
      timeline,
      projectNotes,
      quoteOptions,
    };

    if (!ready) {
      toast.error("Enter a valid zip code and choose at least one waste type first.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke<AdvisorResponse>("ai-project-advisor", {
        body: input,
      });

      if (error || !data) {
        throw error ?? new Error("No advisor response returned.");
      }

      setAdvisor(data);
    } catch {
      setAdvisor({ ...buildFallbackAdvisor(input), source: "offline" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="ai-advisor" className="bg-card rounded-xl border border-primary/30 p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left">
      <div className="flex items-start gap-3 mb-5">
        <div className="h-10 w-10 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
          <Bot className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-xs font-bold tracking-wide text-primary uppercase">AI Project Advisor</p>
          <h3 className="text-xl font-bold text-foreground">Get a smarter dumpster plan</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Turn your zip code, debris type, and project notes into sizing guidance, safety flags, and next steps.
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="text-xs font-bold uppercase text-foreground block mb-2">Project Type</label>
          <Select value={projectType} onValueChange={setProjectType}>
            <SelectTrigger className="bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {projectTypes.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-foreground block mb-2">Timeline</label>
          <Select value={timeline} onValueChange={setTimeline}>
            <SelectTrigger className="bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {timelines.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Textarea
        value={projectNotes}
        onChange={(event) => setProjectNotes(event.target.value)}
        placeholder="Example: 2-car garage cleanout, old furniture, one mattress, driveway placement..."
        className="bg-background mb-4"
      />

      {!ready && (
        <p className="text-xs text-muted-foreground mb-4">
          Select waste type and enter a 5-digit zip code in the quote form before generating a plan.
        </p>
      )}

      <Button onClick={handleGenerate} disabled={loading || !ready} className="w-full text-primary-foreground font-bold">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        Generate AI Plan
      </Button>

      {advisor && (
        <div className="mt-6 space-y-5">
          <div className="rounded-lg bg-background border border-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <p className="text-xs font-bold uppercase text-primary">
                {advisor.source === "openai" ? "Live AI recommendation" : "Smart fallback recommendation"}
              </p>
            </div>
            <p className="text-sm text-foreground">{advisor.summary}</p>
          </div>

          <div>
            <h4 className="font-semibold text-foreground mb-3">Recommended Sizes</h4>
            <div className="grid gap-3">
              {advisor.recommendedSizes.map((size) => (
                <div key={`${size.sizeYards}-${size.label}`} className="rounded-lg bg-background border border-border p-4">
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <p className="font-semibold text-foreground">{size.label}</p>
                    {typeof size.estimatedPrice === "number" && (
                      <span className="text-sm font-bold text-primary">${Math.round(size.estimatedPrice)}+</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{size.rationale}</p>
                  {onSelectSize && (
                    <Button
                      size="sm"
                      variant={selectedSize === size.sizeYards ? "default" : "outline"}
                      className={`mt-3 ${selectedSize === size.sizeYards ? "text-primary-foreground" : ""}`}
                      onClick={() => onSelectSize(size.sizeYards, size.estimatedPrice)}
                    >
                      {selectedSize === size.sizeYards ? "Using this size" : "Use this size"}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary" />
                Project Plan
              </h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {advisor.projectPlan.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                <TriangleAlert className="h-4 w-4 text-primary" />
                Disposal Alerts
              </h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {advisor.disposalAlerts.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIProjectAdvisor;

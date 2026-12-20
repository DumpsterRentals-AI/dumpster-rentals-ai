import { useState } from "react";
import { useNavigate } from "react-router-dom";
import WasteTypePicker from "@/components/WasteTypePicker";
import AddressAutocomplete from "@/components/AddressAutocomplete";
import { toast } from "sonner";

/**
 * The home page quote form. It takes the two answers every order starts with,
 * then hands them to the cart, which looks up the dumpsters and prices.
 */
type Props = {
  /** Heading above the form. Pass null where the page already has its own. */
  heading?: string | null;
};

const QuoteForm = ({ heading = "Get an instant price" }: Props) => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>([]);
  const [address, setAddress] = useState("");

  const toggle = (type: string) => {
    setSelected((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
  };

  const handleSubmit = () => {
    if (selected.length === 0) {
      toast.error("Please select at least one waste type.");
      return;
    }
    if (address.trim().length < 5) {
      toast.error("Please enter the delivery address.");
      return;
    }
    const q = new URLSearchParams({ address: address.trim(), debris: selected.join(",") });
    navigate(`/cart?${q.toString()}`);
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6 md:p-8 max-w-2xl mx-auto shadow-lg text-left">
      {heading && <h3 className="text-lg font-bold text-foreground mb-6">{heading}</h3>}

      <div className="mb-5">
        <span className="text-xs font-bold tracking-wide text-foreground uppercase">Waste Type:</span>
        <WasteTypePicker selected={selected} onToggle={toggle} className="mt-3" />
      </div>

      <div className="mb-6">
        <label htmlFor="quote-address" className="text-xs font-bold tracking-wide text-foreground uppercase">
          Delivery address:
        </label>
        <AddressAutocomplete id="quote-address" value={address} onChange={setAddress} onPick={() => {}} className="mt-3" />
      </div>

      <button
        type="button"
        onClick={handleSubmit}
        className="flex min-h-[3.25rem] w-full items-center justify-center rounded-xl bg-cta px-8 py-3 text-base font-bold text-cta-foreground shadow-md transition-colors hover:bg-cta/90"
      >
        Get My Instant Quote
      </button>
      <p className="mt-3 text-center text-xs sm:text-sm text-muted-foreground">
        Takes 30 seconds <span aria-hidden="true">•</span> Driveway-safe delivery <span aria-hidden="true">•</span>{" "}
        Cancel anytime
      </p>
    </div>
  );
};

export default QuoteForm;

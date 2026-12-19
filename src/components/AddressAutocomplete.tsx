import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { suggestAddresses, type AddressSuggestion } from "@/lib/address-suggest";

type Props = {
  id?: string;
  value: string;
  onChange: (text: string) => void;
  /** Called when the customer picks a suggestion. */
  onPick: (suggestion: AddressSuggestion) => void;
  placeholder?: string;
  className?: string;
};

/**
 * A delivery address box that suggests full addresses as the customer types.
 * Arrow keys move through the list, Enter picks, Escape closes it. If the
 * suggestions cannot be reached it is still an ordinary text box.
 */
const AddressAutocomplete = ({ id, value, onChange, onPick, placeholder = "Street address, city and ZIP", className = "" }: Props) => {
  const listId = useId();
  const [options, setOptions] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Text that came from a pick: no need to look it up again.
  const picked = useRef("");

  useEffect(() => {
    if (value.trim().length < 4 || value === picked.current) {
      setOptions([]);
      setOpen(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const found = await suggestAddresses(value, controller.signal);
      if (controller.signal.aborted) return;
      setOptions(found);
      setActive(-1);
      setOpen(found.length > 0);
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const pick = (suggestion: AddressSuggestion) => {
    picked.current = suggestion.label;
    onChange(suggestion.label);
    onPick(suggestion);
    setOpen(false);
    setOptions([]);
  };

  return (
    <div className={`relative ${className}`}>
      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-black" aria-hidden="true" />
      <Input
        id={id}
        value={value}
        onChange={(e) => {
          picked.current = "";
          onChange(e.target.value);
        }}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => (i + 1) % options.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            pick(options[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onFocus={() => options.length > 0 && setOpen(true)}
        placeholder={placeholder}
        autoComplete="street-address"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        className="h-12 rounded-xl bg-background pl-10 text-base"
      />
      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-border bg-popover text-left shadow-lg">
          <ul id={listId} role="listbox" aria-label="Address suggestions">
            {options.map((option, i) => (
              <li
                key={option.label}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // Mouse down, not click: it must land before the box loses focus.
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(option);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex min-h-[2.75rem] cursor-pointer items-center px-3 py-2 text-sm text-foreground ${
                  i === active ? "bg-accent" : ""
                }`}
              >
                {option.label}
              </li>
            ))}
          </ul>
          <p className="border-t border-border px-3 py-1.5 text-[11px] text-muted-foreground">
            Suggestions © OpenStreetMap contributors
          </p>
        </div>
      )}
    </div>
  );
};

export default AddressAutocomplete;

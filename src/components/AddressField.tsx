import { useEffect, useId, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { FoundAddress } from "@/lib/google-maps";
import {
  newLookupSession,
  pickAddress,
  shouldSuggest,
  suggestAddresses,
  type AddressSuggestion,
} from "@/lib/address-lookup";

type Props = {
  id: string;
  /** The text in the box. */
  value: string;
  /** The customer typed. Whatever address was picked before no longer stands. */
  onType: (text: string) => void;
  /** The customer picked a suggestion and Google has looked it up. */
  onPick: (address: FoundAddress) => void;
  /** Called when a picked suggestion could not be looked up. */
  onPickFailed?: () => void;
  placeholder?: string;
  className?: string;
  "aria-describedby"?: string;
};

/** Long enough that a fast typist sends one request per pause, not one per letter. */
const TYPING_PAUSE_MS = 220;

/**
 * A delivery address box that lists matching addresses as the customer types.
 *
 * Google is asked only once the customer starts typing here. If suggestions
 * can't be fetched (Google down, or the Places API not switched on for the
 * key) the box keeps working as a plain text box and the form reads a ZIP or
 * a full address from it.
 */
const AddressField = ({ id, value, onType, onPick, onPickFailed, placeholder, className, ...rest }: Props) => {
  const listId = useId();
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [busy, setBusy] = useState(false);

  const session = useRef(newLookupSession());
  // Counts requests so a slow answer for "12 Ma" can't replace a newer one for "12 Main".
  const latest = useRef(0);
  const timer = useRef<number>();
  const unavailable = useRef(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const ask = (text: string) => {
    window.clearTimeout(timer.current);
    const turn = ++latest.current;
    if (unavailable.current || !shouldSuggest(text)) {
      setSuggestions([]);
      close();
      return;
    }
    timer.current = window.setTimeout(async () => {
      try {
        const found = await suggestAddresses(text.trim(), session.current);
        if (turn !== latest.current) return;
        setSuggestions(found);
        setOpen(found.length > 0);
        setActive(-1);
      } catch {
        // No suggestions for the rest of this visit; the box still takes a typed address or ZIP.
        unavailable.current = true;
        if (turn === latest.current) {
          setSuggestions([]);
          close();
        }
      }
    }, TYPING_PAUSE_MS);
  };

  const pick = async (suggestion: AddressSuggestion) => {
    latest.current++;
    window.clearTimeout(timer.current);
    close();
    setSuggestions([]);
    onType(suggestion.label);
    setBusy(true);
    try {
      const found = await pickAddress(suggestion, session.current);
      if (found) onPick(found);
      else onPickFailed?.();
    } catch {
      onPickFailed?.();
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        close();
      }
      return;
    }
    if (!suggestions.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setOpen(true);
      setActive((current) => (current + step + suggestions.length + (current < 0 && step < 0 ? 1 : 0)) % suggestions.length);
      return;
    }
    if (event.key === "Enter" && open && active >= 0) {
      // Enter chooses the highlighted address; it does not send the form.
      event.preventDefault();
      void pick(suggestions[active]);
    }
  };

  return (
    <div className={cn("relative", className)}>
      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        id={id}
        value={value}
        onChange={(event) => {
          onType(event.target.value);
          ask(event.target.value);
        }}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(suggestions.length > 0)}
        // Late enough that a click on a suggestion lands before the list goes away.
        onBlur={() => window.setTimeout(close, 120)}
        placeholder={placeholder}
        // Browsers' own address pop-up would sit on top of the list.
        autoComplete="off"
        spellCheck={false}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-describedby={rest["aria-describedby"]}
        className="bg-background pl-9 pr-9"
      />
      {busy && (
        <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-label="Looking up the address" />
      )}

      <div
        className={cn(
          "absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-border bg-popover shadow-lg",
          !open && "hidden",
        )}
      >
        <ul id={listId} role="listbox" aria-label="Matching addresses">
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // mousedown, so the choice is made before the box loses focus
              onMouseDown={(event) => {
                event.preventDefault();
                void pick(suggestion);
              }}
              onMouseEnter={() => setActive(index)}
              className={cn(
                "cursor-pointer px-3 py-2.5 text-sm leading-snug",
                index === active ? "bg-secondary text-secondary-foreground" : "text-popover-foreground",
              )}
            >
              <span className="font-medium">{suggestion.main}</span>
              {suggestion.rest && <span className="text-muted-foreground"> {suggestion.rest}</span>}
            </li>
          ))}
        </ul>
        <p className="border-t border-border px-3 py-1.5 text-right text-[11px] text-muted-foreground">
          Powered by Google
        </p>
      </div>
    </div>
  );
};

export default AddressField;

/**
 * Build a calendar (.ics) file with the delivery day and the planned pickup
 * day, so the customer gets a reminder the evening before each.
 */

/** Parse "2026-12-24" as a local date (no time-zone shift). */
export function parseDay(isoDay: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDay.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function addDays(day: Date, days: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

/** "20261224" */
const compact = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;

/** Commas, semicolons, backslashes and line breaks must be escaped in .ics text. */
const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

export type CalendarInput = {
  /** Delivery day as "YYYY-MM-DD". */
  deliveryDay: string;
  /** Days the dumpster stays on site. */
  rentalDays: number;
  /** "20 yard" */
  sizeName: string;
  /** "driveway", "street"... used in the reminder text. */
  spot?: string;
  orderNumber?: string;
  /** Injected in tests so the output is stable. */
  now?: Date;
};

export function buildCalendar(input: CalendarInput): string | null {
  const delivery = parseDay(input.deliveryDay);
  if (!delivery) return null;
  const pickup = addDays(delivery, Math.max(1, Math.round(input.rentalDays) || 1));
  const stamp = (input.now ?? new Date()).toISOString().replace(/[-:]|\.\d+/g, "");
  const ref = input.orderNumber ? ` Order ${input.orderNumber}.` : "";

  const event = (day: Date, title: string, description: string, index: number) =>
    [
      "BEGIN:VEVENT",
      `UID:${stamp}-${index}@dumpsterrentals.ai`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(day)}`,
      `DTEND;VALUE=DATE:${compact(addDays(day, 1))}`,
      `SUMMARY:${escapeText(title)}`,
      `DESCRIPTION:${escapeText(description)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT12H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(title)}`,
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DumpsterRentals.AI//Booking//EN",
    event(
      delivery,
      `Dumpster delivery (${input.sizeName})`,
      `Clear the ${input.spot ?? "spot"} and lay plywood down before the truck arrives.${ref}`,
      1,
    ),
    event(
      pickup,
      `Dumpster pickup planned (${input.sizeName})`,
      `Keep the load level with the top and leave the truck a clear path.${ref}`,
      2,
    ),
    "END:VCALENDAR",
  ].join("\r\n");
}

/** Save the calendar file from the browser. Returns false if there was nothing to save. */
export function downloadCalendar(input: CalendarInput, filename = "dumpster-dates.ics"): boolean {
  const text = buildCalendar(input);
  if (!text) return false;
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

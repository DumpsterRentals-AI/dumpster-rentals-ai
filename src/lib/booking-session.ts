const SESSION_KEY = "dra_booking_session";

export interface BookingSession {
  zip?: string;
  debris?: string[];
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  address?: string;
  projectType?: string;
}

export function loadBookingSession(): BookingSession {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as BookingSession) : {};
  } catch {
    return {};
  }
}

export function saveBookingSession(partial: Partial<BookingSession>) {
  try {
    const current = loadBookingSession();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...current, ...partial }));
  } catch {
    // ignore quota / private mode
  }
}

export function clearBookingSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

/** Baymard / choice-architecture default: 20-yard is the industry modal size. */
export const MOST_POPULAR_SIZE_YARDS = 20;

export function tomorrowIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
}

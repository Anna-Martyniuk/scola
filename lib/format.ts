export const CURRENCY_SYMBOL = { UAH: "₴", USD: "$", EUR: "€" } as const;
export type Currency = keyof typeof CURRENCY_SYMBOL;

/** 4000 UAH -> "4,000 ₴"; 25 USD -> "$25". Negative amounts keep their sign. */
export function money(amount: number | string, currency: string) {
  const n = Number(amount);
  const abs = Math.abs(n);
  const body = Number.isInteger(abs)
    ? abs.toLocaleString("en-US")
    : abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sym = CURRENCY_SYMBOL[currency as Currency] ?? currency;
  const text = currency === "UAH" ? `${body} ${sym}` : `${sym}${body}`;
  return n < 0 ? `-${text}` : text;
}

export function fmtDateTime(iso: string, tz: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
}

export function fmtDate(iso: string, tz: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "short" }).format(new Date(iso));
}

/** Calendar date (YYYY-MM-DD) such as subscription_until, formatted without timezone shifts. */
export function fmtPlainDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }).format(new Date(date + "T00:00:00Z"));
}

/** Today's date (YYYY-MM-DD) in the given timezone. */
export function todayIn(tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

export function daysUntil(date: string, tz: string) {
  const a = Date.parse(todayIn(tz) + "T00:00:00Z");
  const b = Date.parse(date + "T00:00:00Z");
  return Math.round((b - a) / 864e5);
}

export function isValidTimezone(tz: string) {
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; }
}

/** Accepts "meet.google.com/abc" or a full URL. Only http(s) is allowed. Empty string clears the link. */
export function normalizeMeetingUrl(raw: string): { value: string | null; error?: string } {
  const text = raw.trim();
  if (!text) return { value: null };
  if (text.length > 500) return { value: null, error: "That link is too long." };
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("protocol");
    if (!url.hostname.includes(".")) throw new Error("host");
    return { value: url.toString() };
  } catch {
    return { value: null, error: "Enter a valid Zoom, Google Meet or Teams link." };
  }
}

/** "https://meet.google.com/abc-defg-hij" -> "meet.google.com/abc-defg-hij" (shortened). */
export function meetingDomain(url: string) {
  try {
    const u = new URL(url);
    const path = u.pathname.length > 1 ? u.pathname.slice(0, 16) + (u.pathname.length > 16 ? "…" : "") : "";
    return u.host + path;
  } catch {
    return url;
  }
}

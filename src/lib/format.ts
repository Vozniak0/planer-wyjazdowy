import type { CurrencyCode } from "@/types/trip";

/**
 * Formats an integer amount in cents/grosze using Polish formatting:
 * space as thousands separator and comma for decimals (e.g. "2 480,00 PLN").
 */
export function formatCurrency(
  amountCents: number,
  currency: CurrencyCode = "PLN",
  includeCode = true
): string {
  const isNegative = amountCents < 0;
  const abs = Math.abs(amountCents) / 100;
  const [intPart, decPart] = abs.toFixed(2).split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const formatted = `${isNegative ? "-" : ""}${grouped},${decPart}`;
  return includeCode ? `${formatted} ${currency}` : formatted;
}

export function formatRatio(done: number, total: number): string {
  return `${done}/${total}`;
}

/**
 * Calculates whole days from today until startDate (YYYY-MM-DD).
 * Returns negative when the trip has already started/passed.
 */
export function daysUntil(startDate: string, now: Date = new Date()): number {
  const [y, m, d] = startDate.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function pluralDaysPl(n: number): string {
  const abs = Math.abs(n);
  if (abs === 1) return "dzień";
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) {
    return "dni";
  }
  return "dni";
}

export function getTripDays(startDate: string, endDate: string): string[] {
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  const cur = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  const out: string[] = [];
  let guard = 0;
  while (cur <= end && guard < 31) {
    const yy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, "0");
    const dd = String(cur.getDate()).padStart(2, "0");
    out.push(`${yy}-${mm}-${dd}`);
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return out;
}

const WEEKDAYS_PL = [
  "Niedziela",
  "Poniedziałek",
  "Wtorek",
  "Środa",
  "Czwartek",
  "Piątek",
  "Sobota",
];

const MONTHS_SHORT_PL = [
  "sty",
  "lut",
  "mar",
  "kwi",
  "maj",
  "cze",
  "lip",
  "sie",
  "wrz",
  "paź",
  "lis",
  "gru",
];

export function formatDayTab(isoDate: string): { weekday: string; shortDate: string } {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return {
    weekday: WEEKDAYS_PL[date.getDay()],
    shortDate: `${d} ${MONTHS_SHORT_PL[m - 1]}`,
  };
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  return `${parts[2]} ${MONTHS_SHORT_PL[parts[1] - 1]}`;
}

export function parseAmountToCents(input: string): number | null {
  const cleaned = input.replace(/\s+/g, "").replace(",", ".");
  if (!cleaned || !/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}

export function generateInviteCode(length = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

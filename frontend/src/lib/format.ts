export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?';

export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(iso).toLocaleDateString(undefined, opts);

export const fmtDateTime = (iso: string, tz?: string) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: tz });

export const money = (n: number | null, cur: string) =>
  n == null ? '' : new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n);

export const budgetText = (min: number | null, max: number | null, cur: string) =>
  min != null && max != null ? `${money(min, cur)}–${money(max, cur)}` : max != null ? `up to ${money(max, cur)}` : min != null ? `from ${money(min, cur)}` : 'No budget set';

/** Next 25 Dec at local midnight (or this year's if not yet passed). */
export function nextChristmas(now = new Date()) {
  let t = new Date(now.getFullYear(), 11, 25);
  if (now >= new Date(now.getFullYear(), 11, 26)) t = new Date(now.getFullYear() + 1, 11, 25);
  return t;
}

export const parts = (ms: number) => {
  ms = Math.max(0, ms);
  return { d: Math.floor(ms / 864e5), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60, s: Math.floor(ms / 1e3) % 60 };
};
export const pad = (n: number) => String(n).padStart(2, '0');

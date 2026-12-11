const wholePrice = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const exactPrice = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

const eventDate = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
const fullDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const DAY_MS = 86_400_000;

/** ₹1,250 for whole amounts, ₹1,250.50 when there are paise. */
export const formatPrice = (amount: number): string =>
  (Number.isInteger(amount) ? wholePrice : exactPrice).format(amount);

/** "Sat, 2 Jan, 7:30 pm" in the viewer's own time zone. */
export const formatEventDate = (iso: string): string => eventDate.format(new Date(iso));

/** "2 Jan 2027, 7:30 pm" */
export const formatFullDate = (iso: string): string => fullDate.format(new Date(iso));

export const hasStarted = (iso: string, now = Date.now()): boolean => Date.parse(iso) <= now;

/** A short, human countdown such as "Tomorrow" or "In 6 days". */
export function timeUntil(iso: string, now = Date.now()): string {
  const diff = Date.parse(iso) - now;
  if (diff <= 0) return "Started";
  if (diff < DAY_MS) return "Today";
  const days = Math.floor(diff / DAY_MS);
  return days === 1 ? "Tomorrow" : `In ${days} days`;
}

/** Convert an ISO string to the value a <input type="datetime-local"> expects (local time). */
export function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const pluralise = (count: number, singular: string, plural = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : plural}`;

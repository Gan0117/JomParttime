const TZ = "Asia/Kuala_Lumpur";

export function formatMytDate(iso: string): string {
  return new Intl.DateTimeFormat("en-MY", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatMytTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function formatMytTimeRange(startIso: string, endIso: string): string {
  return `${formatMytTime(startIso)} – ${formatMytTime(endIso)} MYT`;
}

/** YYYY-MM-DD / HH:mm in MYT, for date & time inputs. */
export function toMytDateInput(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function toMytTimeInput(iso: string): string {
  return formatMytTime(iso);
}

export function shiftHours(startIso: string, endIso: string): number {
  return Math.round(((new Date(endIso).getTime() - new Date(startIso).getTime()) / 36e5) * 10) / 10;
}

function rm(value: number): string {
  return `RM${Number.isInteger(value) ? value : value.toFixed(2)}`;
}

export function formatPay(hourlyRate: number | null, totalPayment: number | null): string {
  if (hourlyRate !== null) return `${rm(hourlyRate)}/hr`;
  if (totalPayment !== null) return `${rm(totalPayment)} total`;
  return "Pay not stated";
}

export function formatTotalPay(totalPayment: number | null): string | null {
  return totalPayment !== null ? `${rm(totalPayment)} total` : null;
}

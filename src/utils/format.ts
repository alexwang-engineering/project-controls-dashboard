import { format, parseISO } from "date-fns";

const currency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  signDisplay: "negative", // never "-£0"
  maximumFractionDigits: 0,
});

const compactCurrency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  signDisplay: "negative", // never "-£0"
  notation: "compact",
  maximumFractionDigits: 1,
});

const percentage = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 1,
});

export const formatCurrency = (value: number) => currency.format(value);
export const formatCompactCurrency = (value: number) =>
  compactCurrency.format(value);
export const formatPercent = (value: number | null) =>
  value === null ? "Not available" : percentage.format(value);
export const formatIndex = (value: number | null) =>
  value === null ? "N/A" : value.toFixed(3);
/** "1 day", "3 days", "+1 day": pass signed for a change. */
export const formatCount = (count: number, unit: string, signed = false) =>
  `${signed && count > 0 ? "+" : ""}${count} ${unit}${Math.abs(count) === 1 ? "" : "s"}`;
export const formatDate = (value: string) =>
  format(parseISO(value), "d MMM yyyy");

/** Short date for tables: "19 Apr 26". */
export const formatShortDate = (value: string) => format(parseISO(value), "d MMM yy");

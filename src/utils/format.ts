import type { Currency, TransactionStatus } from "../types";

export function formatCurrency(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

export function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(ts));
}

export const statusLabel = (s: TransactionStatus): string =>
  ({ processing: "Processing", success: "Success", failed: "Failed", timeout: "Timed out" })[s];

export const shortId = (id: string): string => id.slice(0, 8);

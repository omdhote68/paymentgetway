import type { CardType } from "../types";

export const digitsOnly = (value: string): string => value.replace(/\D/g, "");

export function detectCardType(rawNumber: string): CardType {
  const n = digitsOnly(rawNumber);
  if (/^3[47]/.test(n)) return "amex";
  if (/^4/.test(n)) return "visa";
  if (/^5[1-5]/.test(n)) return "mastercard";
  const first4 = parseInt(n.slice(0, 4), 10);
  if (n.length >= 4 && first4 >= 2221 && first4 <= 2720) return "mastercard";
  return "unknown";
}

export const cardLabel = (type: CardType): string =>
  ({ visa: "Visa", mastercard: "Mastercard", amex: "Amex", unknown: "Card" })[type];

export const cardNumberLength = (type: CardType): number => (type === "amex" ? 15 : 16);
export const cvvLength = (type: CardType): number => (type === "amex" ? 4 : 3);

/** Formats digits as "4242 4242 4242 4242" (or Amex 4-6-5). */
export function formatCardNumber(value: string): string {
  const digits = digitsOnly(value);
  const type = detectCardType(digits);
  const trimmed = digits.slice(0, cardNumberLength(type));
  if (type === "amex") {
    return [trimmed.slice(0, 4), trimmed.slice(4, 10), trimmed.slice(10, 15)]
      .filter(Boolean)
      .join(" ");
  }
  return (trimmed.match(/.{1,4}/g) ?? []).join(" ");
}

/** Auto inserts "/" after the month: "1225" -> "12/25". */
export function formatExpiry(value: string, previous = ""): string {
  const digits = digitsOnly(value).slice(0, 4);
  // allow backspacing over the slash
  if (previous.endsWith("/") && value.length < previous.length) return digits.slice(0, 1);
  if (digits.length === 0) return "";
  if (digits.length === 1) return digits[0] > "1" ? `0${digits}/` : digits;
  if (digits.length === 2) return value.endsWith("/") || value.length > 2 ? `${digits}/` : digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Luhn checksum. */
export function passesLuhn(rawNumber: string): boolean {
  const digits = digitsOnly(rawNumber);
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return digits.length > 0 && sum % 10 === 0;
}

export function maskCardNumber(formatted: string, type: CardType): string {
  const placeholder = type === "amex" ? "•••• •••••• •••••" : "•••• •••• •••• ••••";
  const digits = digitsOnly(formatted);
  let i = 0;
  return placeholder.replace(/•/g, () => (i < digits.length ? digits[i++] : "•"));
}

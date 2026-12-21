import type { FormErrors, FormField, FormValues } from "../types";
import { cardNumberLength, cvvLength, detectCardType, digitsOnly, passesLuhn } from "./card";

export const MAX_AMOUNT = 1_000_000;

export function isExpiryInPast(expiry: string, now = new Date()): boolean {
  const [mm, yy] = expiry.split("/").map(Number);
  const year = 2000 + yy;
  // A card is valid through the last day of its expiry month.
  const endOfMonth = new Date(year, mm, 0, 23, 59, 59);
  return endOfMonth < now;
}

export function validateField(field: FormField, values: FormValues): string | undefined {
  switch (field) {
    case "cardholderName": {
      const name = values.cardholderName.trim();
      if (!name) return "Enter the name on the card.";
      if (name.length < 2) return "Name is too short.";
      if (!/^[\p{L}][\p{L} .'-]*$/u.test(name)) return "Use letters only.";
      return undefined;
    }
    case "cardNumber": {
      const digits = digitsOnly(values.cardNumber);
      if (!digits) return "Enter your card number.";
      const type = detectCardType(digits);
      if (type === "unknown") return "We accept Visa, Mastercard and Amex.";
      if (digits.length < cardNumberLength(type)) {
        return `Card number must be ${cardNumberLength(type)} digits.`;
      }
      if (!passesLuhn(digits)) return "Card number is invalid.";
      return undefined;
    }
    case "expiry": {
      if (!values.expiry) return "Enter the expiry date.";
      if (!/^\d{2}\/\d{2}$/.test(values.expiry)) return "Use MM/YY format.";
      const month = Number(values.expiry.slice(0, 2));
      if (month < 1 || month > 12) return "Month must be 01–12.";
      if (isExpiryInPast(values.expiry)) return "This card has expired.";
      return undefined;
    }
    case "cvv": {
      const type = detectCardType(values.cardNumber);
      const len = cvvLength(type);
      if (!values.cvv) return "Enter the security code.";
      if (!/^\d+$/.test(values.cvv) || values.cvv.length !== len) {
        return `CVV must be ${len} digits.`;
      }
      return undefined;
    }
    case "amount": {
      if (!values.amount) return "Enter an amount.";
      const n = Number(values.amount);
      if (!Number.isFinite(n) || n <= 0) return "Amount must be greater than 0.";
      if (n > MAX_AMOUNT) return "Amount is too large.";
      if (!/^\d+(\.\d{1,2})?$/.test(values.amount)) return "Use up to 2 decimal places.";
      return undefined;
    }
    case "currency":
      return undefined;
  }
}

export const FIELDS: FormField[] = ["cardholderName", "cardNumber", "expiry", "cvv", "amount"];

export function validateAll(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  for (const f of FIELDS) {
    const msg = validateField(f, values);
    if (msg) errors[f] = msg;
  }
  return errors;
}

export const isFormValid = (values: FormValues): boolean =>
  Object.keys(validateAll(values)).length === 0;

import { useCallback, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import type { FormField, FormValues, TouchedFields } from "../types";
import { cvvLength, detectCardType, digitsOnly, formatCardNumber, formatExpiry } from "../utils/card";
import { isFormValid, validateAll } from "../utils/validation";

const INITIAL: FormValues = {
  cardholderName: "",
  cardNumber: "",
  expiry: "",
  cvv: "",
  amount: "",
  currency: "INR",
};

/** Form state + formatting + per-field validation. Keeps logic out of JSX. */
export function usePaymentForm() {
  const [values, setValues] = useState<FormValues>(INITIAL);
  const [touched, setTouched] = useState<TouchedFields>({});

  const allErrors = useMemo(() => validateAll(values), [values]);
  const isValid = useMemo(() => isFormValid(values), [values]);
  const cardType = useMemo(() => detectCardType(values.cardNumber), [values.cardNumber]);

  // Show an error once the field was touched (blur) or has content (as the user types).
  const errors = useMemo(() => {
    const visible: typeof allErrors = {};
    (Object.keys(allErrors) as FormField[]).forEach((f) => {
      const hasValue = String(values[f]).length > 0;
      if (touched[f] || hasValue) visible[f] = allErrors[f];
    });
    return visible;
  }, [allErrors, touched, values]);

  const setValue = useCallback(<K extends FormField>(field: K, value: FormValues[K]) => {
    setValues((v) => ({ ...v, [field]: value }));
  }, []);

  const handleChange = useCallback(
    (field: FormField) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const raw = e.target.value;
      setValues((prev) => {
        switch (field) {
          case "cardNumber": {
            const formatted = formatCardNumber(raw);
            // trim CVV if the new card type allows fewer digits
            const len = cvvLength(detectCardType(formatted));
            return { ...prev, cardNumber: formatted, cvv: prev.cvv.slice(0, len) };
          }
          case "expiry":
            return { ...prev, expiry: formatExpiry(raw, prev.expiry) };
          case "cvv":
            return { ...prev, cvv: digitsOnly(raw).slice(0, cvvLength(detectCardType(prev.cardNumber))) };
          case "amount": {
            // digits and a single dot, max 2 decimals
            const cleaned = raw.replace(/[^\d.]/g, "");
            const [int, ...rest] = cleaned.split(".");
            const next = rest.length ? `${int}.${rest.join("").slice(0, 2)}` : int;
            return { ...prev, amount: next };
          }
          case "currency":
            return { ...prev, currency: raw as FormValues["currency"] };
          default:
            return { ...prev, [field]: raw };
        }
      });
    },
    [],
  );

  const handleBlur = useCallback(
    (field: FormField) => () => setTouched((t) => ({ ...t, [field]: true })),
    [],
  );

  const touchAll = useCallback(() => {
    setTouched({ cardholderName: true, cardNumber: true, expiry: true, cvv: true, amount: true });
  }, []);

  const reset = useCallback(() => {
    setValues(INITIAL);
    setTouched({});
  }, []);

  return { values, errors, touched, isValid, cardType, setValue, handleChange, handleBlur, touchAll, reset };
}

import { useEffect, useRef } from "react";
import type { FormEvent } from "react";
import { usePaymentForm } from "../hooks/usePaymentForm";
import type { FormValues } from "../types";
import { cvvLength } from "../utils/card";
import { CardBadge } from "./CardBadge";
import { CardInput } from "./CardInput";
import { CardPreview } from "./CardPreview";

interface Props {
  onSubmit: (values: FormValues) => void;
  disabled?: boolean;
}

export function PaymentForm({ onSubmit, disabled }: Props) {
  const form = usePaymentForm();
  const { values, errors, isValid, cardType } = form;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const submittedRef = useRef(false);

  // Return focus to the start of the form whenever it (re)appears.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    // Prevent double submission (double click / Enter spam).
    if (submittedRef.current || disabled) return;
    if (!isValid) {
      form.touchAll();
      return;
    }
    submittedRef.current = true;
    onSubmit(values);
  };

  return (
    <section aria-labelledby="form-title">
      <h2 id="form-title" ref={headingRef} tabIndex={-1}>
        Pay securely
      </h2>

      <CardPreview
        cardNumber={values.cardNumber}
        cardholderName={values.cardholderName}
        expiry={values.expiry}
        cardType={cardType}
      />

      <form onSubmit={handleSubmit} noValidate aria-label="Payment form">
        <CardInput
          id="cardholderName"
          label="Cardholder name"
          value={values.cardholderName}
          error={errors.cardholderName}
          autoComplete="cc-name"
          placeholder="Name as shown on card"
          disabled={disabled}
          onChange={form.handleChange("cardholderName")}
          onBlur={form.handleBlur("cardholderName")}
        />

        <CardInput
          id="cardNumber"
          label="Card number"
          value={values.cardNumber}
          error={errors.cardNumber}
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="4242 4242 4242 4242"
          maxLength={19}
          disabled={disabled}
          adornment={<CardBadge type={cardType} />}
          onChange={form.handleChange("cardNumber")}
          onBlur={form.handleBlur("cardNumber")}
        />

        <div className="field-pair">
          <CardInput
            id="expiry"
            label="Expiry (MM/YY)"
            value={values.expiry}
            error={errors.expiry}
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            maxLength={5}
            disabled={disabled}
            onChange={form.handleChange("expiry")}
            onBlur={form.handleBlur("expiry")}
          />
          <CardInput
            id="cvv"
            label="CVV"
            value={values.cvv}
            error={errors.cvv}
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder={"•".repeat(cvvLength(cardType))}
            maxLength={cvvLength(cardType)}
            hint={cardType === "amex" ? "4 digits on the front" : undefined}
            disabled={disabled}
            onChange={form.handleChange("cvv")}
            onBlur={form.handleBlur("cvv")}
          />
        </div>

        <CardInput
          id="amount"
          label="Amount"
          value={values.amount}
          error={errors.amount}
          inputMode="decimal"
          placeholder="0.00"
          disabled={disabled}
          prefix={
            <select
              aria-label="Currency"
              className="currency"
              value={values.currency}
              disabled={disabled}
              onChange={form.handleChange("currency")}
            >
              <option value="INR">INR ₹</option>
              <option value="USD">USD $</option>
            </select>
          }
          onChange={form.handleChange("amount")}
          onBlur={form.handleBlur("amount")}
        />

        <button type="submit" className="btn btn-primary" disabled={!isValid || disabled}>
          {values.amount && !errors.amount
            ? `Pay ${values.currency === "INR" ? "₹" : "$"}${values.amount}`
            : "Pay now"}
        </button>
        <p className="hint center">Demo only — no real payment is made. Try card 4242 4242 4242 4242.</p>
      </form>
    </section>
  );
}

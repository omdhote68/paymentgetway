import { useCallback, useEffect, useRef } from "react";
import { processPayment } from "../services/mockGateway";
import { usePaymentStore } from "../store/paymentStore";
import { GatewayNetworkError } from "../types";
import type { FormValues, PaymentPayload } from "../types";
import { detectCardType, digitsOnly } from "../utils/card";

export const CLIENT_TIMEOUT_MS = 6000;

const MESSAGES = {
  timeout:
    "The bank took too long to respond. You have not been charged unless you see a confirmation. Please try again.",
  network:
    "We couldn't reach the payment service. Check your internet connection and try again.",
  offline: "You appear to be offline. Reconnect to the internet and try again.",
  unknown: "Something went wrong while processing your payment. Please try again.",
} as const;

const isAbortError = (e: unknown): boolean => e instanceof DOMException && e.name === "AbortError";

/**
 * Owns the payment lifecycle: builds the payload, calls the gateway with a 6s
 * AbortController timeout, and translates outcomes into store updates.
 * Card details are kept only in a ref (never in the store / localStorage).
 */
export function usePayment() {
  const payloadRef = useRef<PaymentPayload | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);

  const runAttempt = useCallback(async () => {
    const payload = payloadRef.current;
    if (!payload || inFlightRef.current) return;
    inFlightRef.current = true;

    const store = usePaymentStore.getState();

    const controller = new AbortController();
    controllerRef.current = controller;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    try {
      if (!navigator.onLine) throw new GatewayNetworkError("offline");
      const result = await processPayment(payload, controller.signal);
      store.completeWithResult(result);
    } catch (e) {
      if (isAbortError(e)) {
        if (timedOut) store.failWith("timeout", MESSAGES.timeout);
        // otherwise: cancelled on unmount, nothing to show
      } else if (e instanceof GatewayNetworkError) {
        store.failWith("network", navigator.onLine ? MESSAGES.network : MESSAGES.offline);
      } else {
        store.failWith("network", MESSAGES.unknown);
      }
    } finally {
      clearTimeout(timer);
      inFlightRef.current = false;
      controllerRef.current = null;
    }
  }, []);

  /** First attempt: generates the idempotency key (transaction id) once. */
  const submit = useCallback(
    (values: FormValues) => {
      if (inFlightRef.current || usePaymentStore.getState().status === "processing") return;
      const digits = digitsOnly(values.cardNumber);
      const cardType = detectCardType(digits);
      const id = crypto.randomUUID();
      const amount = Number(values.amount);

      payloadRef.current = {
        transactionId: id,
        cardholderName: values.cardholderName.trim(),
        cardNumber: digits,
        expiry: values.expiry,
        cvv: values.cvv,
        amount,
        currency: values.currency,
      };

      usePaymentStore.getState().beginPayment({
        id,
        amount,
        currency: values.currency,
        cardType,
        cardLast4: digits.slice(-4),
        cardholderName: values.cardholderName.trim(),
      });
      void runAttempt();
    },
    [runAttempt],
  );

  /** Retry re-sends the SAME transaction id. */
  const retry = useCallback(() => {
    if (inFlightRef.current) return;
    const before = usePaymentStore.getState();
    if (!payloadRef.current) return;
    before.beginRetry();
    if (usePaymentStore.getState().status === "processing") void runAttempt();
  }, [runAttempt]);

  const startNew = useCallback(() => {
    payloadRef.current = null;
    usePaymentStore.getState().reset();
  }, []);

  // Cancel any in-flight request on unmount.
  useEffect(() => () => controllerRef.current?.abort(), []);

  return { submit, retry, startNew };
}

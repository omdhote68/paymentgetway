import { GatewayNetworkError } from "../types";
import type { GatewayResult, PaymentPayload } from "../types";

const FAILURE_REASONS = [
  "Insufficient funds",
  "Card declined by issuer",
  "Suspected fraud – transaction blocked",
  "Transaction limit exceeded",
];

const NETWORK_DELAY_MS = 2000; // normal response latency (~2s processing state)
const TIMEOUT_DELAY_MS = 8000; // "stuck" response, longer than the client's 6s timeout

const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/**
 * Simulates a payment gateway.
 *  ~60% success, ~25% failure (with a reason), ~15% delayed response (8s).
 * Rejects with an AbortError DOMException when the signal aborts.
 * The same transactionId is echoed back, so retries are identifiable.
 */
export function processPayment(
  payload: PaymentPayload,
  signal: AbortSignal,
): Promise<GatewayResult> {
  return new Promise<GatewayResult>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Request aborted", "AbortError"));
      return;
    }

    const roll = Math.random();
    let delay = NETWORK_DELAY_MS;
    let result: GatewayResult;

    if (roll < 0.6) {
      result = { outcome: "success", reference: `PG-${payload.transactionId.slice(0, 8).toUpperCase()}` };
    } else if (roll < 0.85) {
      result = { outcome: "failed", reason: pick(FAILURE_REASONS) };
    } else {
      delay = TIMEOUT_DELAY_MS;
      result = { outcome: "success", reference: "LATE-RESPONSE" };
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Request aborted", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(result);
    }, delay);

    signal.addEventListener("abort", onAbort, { once: true });
  });
}

/** Surfaces a transport-level failure (used by the thin client wrapper when fetch-like errors occur). */
export const networkError = (): GatewayNetworkError => new GatewayNetworkError();

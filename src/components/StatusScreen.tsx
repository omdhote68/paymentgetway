import { useEffect, useRef, useState } from "react";
import { MAX_ATTEMPTS, usePaymentStore } from "../store/paymentStore";
import { formatCurrency, shortId } from "../utils/format";

interface Props {
  onRetry: () => void;
  onNewPayment: () => void;
}

const SLOW_AFTER_MS = 3000;

export function StatusScreen({ onRetry, onNewPayment }: Props) {
  const status = usePaymentStore((s) => s.status);
  const attempt = usePaymentStore((s) => s.attempt);
  const reason = usePaymentStore((s) => s.failureReason);
  const errorKind = usePaymentStore((s) => s.errorKind);
  const id = usePaymentStore((s) => s.activeTransactionId);
  const tx = usePaymentStore((s) => s.transactions.find((t) => t.id === s.activeTransactionId));

  const headingRef = useRef<HTMLHeadingElement>(null);
  const [slow, setSlow] = useState(false);

  // Move focus to the result heading every time the status changes.
  useEffect(() => {
    headingRef.current?.focus();
  }, [status, attempt]);

  // Gentle message when the network is slow.
  useEffect(() => {
    setSlow(false);
    if (status !== "processing") return;
    const t = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(t);
  }, [status, attempt]);

  if (status === "idle") return null;

  const amount = tx ? formatCurrency(tx.amount, tx.currency) : "";
  const canRetry = attempt < MAX_ATTEMPTS;
  const attemptText = `Attempt ${attempt} of ${MAX_ATTEMPTS}`;

  if (status === "processing") {
    return (
      <section className="status status-processing" aria-labelledby="status-title" aria-busy="true">
        <div className="spinner" aria-hidden="true" />
        <h2 id="status-title" ref={headingRef} tabIndex={-1}>
          Processing your payment
        </h2>
        <p role="status">
          {slow
            ? "This is taking longer than usual. Please don't refresh or close this page."
            : "Please wait — do not refresh or press back."}
        </p>
        <p className="muted">{attemptText}</p>
      </section>
    );
  }

  if (status === "success") {
    return (
      <section className="status status-success" aria-labelledby="status-title">
        <div className="icon icon-success" aria-hidden="true">✓</div>
        <h2 id="status-title" ref={headingRef} tabIndex={-1}>
          Payment successful
        </h2>
        <p>{amount} was paid.</p>
        <dl className="details">
          <dt>Transaction ID</dt>
          <dd>{id}</dd>
          {tx?.reference ? (
            <>
              <dt>Reference</dt>
              <dd>{tx.reference}</dd>
            </>
          ) : null}
        </dl>
        <button type="button" className="btn btn-primary" onClick={onNewPayment}>
          Make another payment
        </button>
      </section>
    );
  }

  // failed | timeout
  const isTimeout = status === "timeout";
  const title = isTimeout ? "Payment timed out" : errorKind === "network" ? "Connection problem" : "Payment failed";

  return (
    <section
      className={`status ${isTimeout ? "status-timeout" : "status-failed"}`}
      aria-labelledby="status-title"
    >
      <div className={`icon ${isTimeout ? "icon-timeout" : "icon-failed"}`} aria-hidden="true">
        {isTimeout ? "⏱" : "✕"}
      </div>
      <h2 id="status-title" ref={headingRef} tabIndex={-1}>
        {title}
      </h2>
      <p role="alert">{reason ?? "Something went wrong."}</p>
      <p className="muted">{attemptText}</p>
      <p className="muted small">Transaction ID: {shortId(id ?? "")}…</p>

      {canRetry ? (
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Retry payment ({MAX_ATTEMPTS - attempt} left)
          </button>
          <button type="button" className="btn btn-secondary" onClick={onNewPayment}>
            Cancel
          </button>
        </div>
      ) : (
        <>
          <p className="final" role="alert">
            We couldn't complete this payment after {MAX_ATTEMPTS} attempts. Please try a different
            card or contact your bank.
          </p>
          <div className="actions">
            <button type="button" className="btn btn-retry-disabled" disabled>
              Retry unavailable
            </button>
            <button type="button" className="btn btn-primary" onClick={onNewPayment}>
              Start a new payment
            </button>
          </div>
        </>
      )}
    </section>
  );
}

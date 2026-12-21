import { useEffect, useRef } from "react";
import { usePaymentStore } from "../store/paymentStore";
import { cardLabel } from "../utils/card";
import { formatCurrency, formatDateTime, statusLabel } from "../utils/format";

/** Modal built on the native <dialog>: traps focus and restores it to the opener on close. */
export function TransactionDetails() {
  const selectedId = usePaymentStore((s) => s.selectedTransactionId);
  const tx = usePaymentStore((s) => s.transactions.find((t) => t.id === s.selectedTransactionId));
  const select = usePaymentStore((s) => s.selectTransaction);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (selectedId && tx && !dlg.open) dlg.showModal();
    if (!selectedId && dlg.open) dlg.close();
  }, [selectedId, tx]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="details-title"
      onClose={() => select(null)}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close(); // backdrop click
      }}
    >
      {tx ? (
        <div className="modal-body">
          <h2 id="details-title">Transaction details</h2>
          <dl className="details">
            <dt>Transaction ID</dt>
            <dd>{tx.id}</dd>
            <dt>Status</dt>
            <dd>
              <span className={`pill pill-${tx.status}`}>{statusLabel(tx.status)}</span>
            </dd>
            <dt>Amount</dt>
            <dd>{formatCurrency(tx.amount, tx.currency)}</dd>
            <dt>Card</dt>
            <dd>
              {cardLabel(tx.cardType)} •••• {tx.cardLast4}
            </dd>
            <dt>Cardholder</dt>
            <dd>{tx.cardholderName}</dd>
            <dt>Attempts</dt>
            <dd>{tx.attempts}</dd>
            {tx.failureReason ? (
              <>
                <dt>Reason</dt>
                <dd>{tx.failureReason}</dd>
              </>
            ) : null}
            {tx.reference ? (
              <>
                <dt>Reference</dt>
                <dd>{tx.reference}</dd>
              </>
            ) : null}
            <dt>Created</dt>
            <dd>{formatDateTime(tx.createdAt)}</dd>
            <dt>Last updated</dt>
            <dd>{formatDateTime(tx.updatedAt)}</dd>
          </dl>
          <button type="button" className="btn btn-primary" onClick={() => ref.current?.close()}>
            Close
          </button>
        </div>
      ) : null}
    </dialog>
  );
}

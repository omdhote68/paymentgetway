import { usePaymentStore } from "../store/paymentStore";
import { formatCurrency, formatDateTime, shortId, statusLabel } from "../utils/format";

export function TransactionHistory() {
  const transactions = usePaymentStore((s) => s.transactions);
  const select = usePaymentStore((s) => s.selectTransaction);
  const clear = usePaymentStore((s) => s.clearHistory);

  return (
    <section aria-labelledby="history-title" className="history">
      <div className="history-head">
        <h2 id="history-title">Transaction history</h2>
        {transactions.length > 0 ? (
          <button type="button" className="link-btn" onClick={clear}>
            Clear
          </button>
        ) : null}
      </div>

      {transactions.length === 0 ? (
        <p className="muted">No transactions yet. Your payments will appear here.</p>
      ) : (
        <ul className="history-list">
          {transactions.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className="history-item"
                onClick={(e) => {
                  select(t.id);
                  (e.currentTarget as HTMLElement).dataset.opener = "1";
                }}
                aria-label={`View details for transaction ${shortId(t.id)}, ${formatCurrency(t.amount, t.currency)}, ${statusLabel(t.status)}`}
              >
                <span className="h-main">
                  <span className="h-amount">{formatCurrency(t.amount, t.currency)}</span>
                  <span className="h-id">{shortId(t.id)}…</span>
                </span>
                <span className="h-side">
                  <span className={`pill pill-${t.status}`}>{statusLabel(t.status)}</span>
                  <span className="h-time">{formatDateTime(t.createdAt)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

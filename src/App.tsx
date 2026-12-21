import { PaymentForm } from "./components/PaymentForm";
import { StatusScreen } from "./components/StatusScreen";
import { TransactionDetails } from "./components/TransactionDetails";
import { TransactionHistory } from "./components/TransactionHistory";
import { usePayment } from "./hooks/usePayment";
import { usePaymentStore } from "./store/paymentStore";

export default function App() {
  const status = usePaymentStore((s) => s.status);
  const { submit, retry, startNew } = usePayment();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to payment
      </a>
      <header className="app-header">
        <h1>Payment Gateway</h1>
        <p className="muted">Simulated checkout — no real money moves.</p>
      </header>

      <main id="main" className="layout">
        <div className="panel">
          {status === "idle" ? (
            <PaymentForm onSubmit={submit} />
          ) : (
            <StatusScreen onRetry={retry} onNewPayment={startNew} />
          )}
        </div>
        <aside className="panel">
          <TransactionHistory />
        </aside>
      </main>

      <TransactionDetails />
    </>
  );
}

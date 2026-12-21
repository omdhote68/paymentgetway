export type CardType = "visa" | "mastercard" | "amex" | "unknown";

export type Currency = "INR" | "USD";

/** Lifecycle of the payment currently on screen. */
export type PaymentStatus = "idle" | "processing" | "success" | "failed" | "timeout";

/** Status stored in history (a transaction in history is never idle/processing once finished). */
export type TransactionStatus = "processing" | "success" | "failed" | "timeout";

export interface PaymentPayload {
  transactionId: string;
  cardholderName: string;
  /** Digits only. Never persisted in full. */
  cardNumber: string;
  expiry: string; // MM/YY
  cvv: string;
  amount: number;
  currency: Currency;
}

export type GatewayResult =
  | { outcome: "success"; reference: string }
  | { outcome: "failed"; reason: string };

export interface Transaction {
  id: string;
  amount: number;
  currency: Currency;
  status: TransactionStatus;
  cardType: CardType;
  cardLast4: string;
  cardholderName: string;
  attempts: number;
  failureReason?: string;
  reference?: string;
  createdAt: number;
  updatedAt: number;
}

export interface FormValues {
  cardholderName: string;
  cardNumber: string; // formatted with spaces
  expiry: string;
  cvv: string;
  amount: string;
  currency: Currency;
}

export type FormField = keyof FormValues;
export type FormErrors = Partial<Record<FormField, string>>;
export type TouchedFields = Partial<Record<FormField, boolean>>;

export class GatewayNetworkError extends Error {
  constructor(message = "Network error") {
    super(message);
    this.name = "GatewayNetworkError";
  }
}

import { create } from "zustand";
import type { Currency, CardType, GatewayResult, PaymentStatus, Transaction } from "../types";
import { loadTransactions, saveTransactions } from "../utils/storage";

export const MAX_ATTEMPTS = 3;

export type ErrorKind = "gateway" | "network" | "timeout" | null;

interface StartInput {
  id: string;
  amount: number;
  currency: Currency;
  cardType: CardType;
  cardLast4: string;
  cardholderName: string;
}

interface PaymentState {
  status: PaymentStatus;
  activeTransactionId: string | null;
  attempt: number;
  failureReason: string | null;
  errorKind: ErrorKind;
  transactions: Transaction[];
  selectedTransactionId: string | null;

  beginPayment: (input: StartInput) => void;
  beginRetry: () => void;
  completeWithResult: (result: GatewayResult) => void;
  failWith: (kind: Exclude<ErrorKind, "gateway" | null>, message: string) => void;
  reset: () => void;
  selectTransaction: (id: string | null) => void;
  clearHistory: () => void;
}

const updateTx = (list: Transaction[], id: string, patch: Partial<Transaction>): Transaction[] =>
  list.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t));

export const usePaymentStore = create<PaymentState>((set, get) => ({
  status: "idle",
  activeTransactionId: null,
  attempt: 0,
  failureReason: null,
  errorKind: null,
  transactions: loadTransactions(),
  selectedTransactionId: null,

  beginPayment: (input) => {
    // Guard against double submission.
    if (get().status === "processing") return;
    const now = Date.now();
    const tx: Transaction = {
      ...input,
      status: "processing",
      attempts: 1,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({
      status: "processing",
      activeTransactionId: input.id,
      attempt: 1,
      failureReason: null,
      errorKind: null,
      // Same id never creates a second row.
      transactions: s.transactions.some((t) => t.id === input.id)
        ? s.transactions
        : [tx, ...s.transactions],
    }));
  },

  beginRetry: () => {
    const { status, attempt, activeTransactionId } = get();
    if (status === "processing" || !activeTransactionId || attempt >= MAX_ATTEMPTS) return;
    if (status !== "failed" && status !== "timeout") return;
    set((s) => ({
      status: "processing",
      attempt: attempt + 1,
      failureReason: null,
      errorKind: null,
      transactions: updateTx(s.transactions, activeTransactionId, {
        status: "processing",
        attempts: attempt + 1,
        failureReason: undefined,
      }),
    }));
  },

  completeWithResult: (result) => {
    const id = get().activeTransactionId;
    if (!id) return;
    if (result.outcome === "success") {
      set((s) => ({
        status: "success",
        failureReason: null,
        errorKind: null,
        transactions: updateTx(s.transactions, id, {
          status: "success",
          reference: result.reference,
          failureReason: undefined,
        }),
      }));
    } else {
      set((s) => ({
        status: "failed",
        failureReason: result.reason,
        errorKind: "gateway",
        transactions: updateTx(s.transactions, id, {
          status: "failed",
          failureReason: result.reason,
        }),
      }));
    }
  },

  failWith: (kind, message) => {
    const id = get().activeTransactionId;
    if (!id) return;
    const status = kind === "timeout" ? "timeout" : "failed";
    set((s) => ({
      status,
      failureReason: message,
      errorKind: kind,
      transactions: updateTx(s.transactions, id, { status, failureReason: message }),
    }));
  },

  reset: () =>
    set({
      status: "idle",
      activeTransactionId: null,
      attempt: 0,
      failureReason: null,
      errorKind: null,
    }),

  selectTransaction: (id) => set({ selectedTransactionId: id }),

  clearHistory: () => set({ transactions: [], selectedTransactionId: null }),
}));

// Persist history whenever it changes.
let lastSaved = usePaymentStore.getState().transactions;
usePaymentStore.subscribe((state) => {
  if (state.transactions !== lastSaved) {
    lastSaved = state.transactions;
    saveTransactions(state.transactions);
  }
});

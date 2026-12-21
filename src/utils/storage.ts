import type { Transaction } from "../types";

const KEY = "pg.transactions.v1";

const isTransaction = (t: unknown): t is Transaction =>
  typeof t === "object" &&
  t !== null &&
  typeof (t as Transaction).id === "string" &&
  typeof (t as Transaction).amount === "number" &&
  typeof (t as Transaction).status === "string";

export function loadTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // A transaction still "processing" after a refresh was interrupted: mark it failed.
    return parsed.filter(isTransaction).map((t) =>
      t.status === "processing"
        ? { ...t, status: "failed" as const, failureReason: "Interrupted before completion." }
        : t,
    );
  } catch {
    return [];
  }
}

export function saveTransactions(list: Transaction[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage may be full or blocked (private mode); history just won't persist
  }
}

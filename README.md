# Payment Gateway UI (React + TypeScript + Zustand)

A payment form and full payment lifecycle built with React, with **no third-party payment SDK**. The gateway is simulated by a mock service in the frontend.

- **Live demo:** https://paymentgetway-five.vercel.app/
- **Repository:** https://github.com/omdhote68/paymentgetway

## Setup

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

Requires Node 18+.

## Deploy (Vercel / Netlify)

No backend is needed. Import the repo and use:

- Build command: `npm run build`
- Output directory: `dist`

## Features

| Requirement | Where |
|---|---|
| Form with per-field real-time validation, submit disabled until valid | `hooks/usePaymentForm.ts`, `utils/validation.ts`, `components/PaymentForm.tsx` |
| Card number auto-format, Visa/Mastercard/Amex detection + badge, Luhn check | `utils/card.ts`, `components/CardBadge.tsx` |
| Expiry rejects past dates (valid through end of expiry month) | `utils/validation.ts` |
| CVV 3 digits, 4 for Amex (auto-trims when card type changes) | `utils/validation.ts`, `hooks/usePaymentForm.ts` |
| INR / USD currency selector | `components/PaymentForm.tsx` |
| Live card preview | `components/CardPreview.tsx` |
| Lifecycle: Idle, Processing, Success, Failed, Timeout, each with its own screen | `store/paymentStore.ts`, `components/StatusScreen.tsx` |
| Mock gateway: ~60% success, ~25% failure with reason, ~15% 8s delay; takes an `AbortSignal` | `services/mockGateway.ts` |
| 6s client timeout via `AbortController` | `hooks/usePayment.ts` |
| Retry up to 3 attempts, "Attempt N of 3", final failure message, same transaction ID | `store/paymentStore.ts`, `components/StatusScreen.tsx` |
| Transaction history in localStorage, click for details | `components/TransactionHistory.tsx`, `components/TransactionDetails.tsx`, `utils/storage.ts` |
| Idempotency: `crypto.randomUUID()` before first attempt, reused for retries | `hooks/usePayment.ts` |

## Folder structure

```
src/
  components/   CardInput, CardBadge, CardPreview, PaymentForm, StatusScreen,
                TransactionHistory, TransactionDetails
  hooks/        usePaymentForm (form logic), usePayment (lifecycle + timeout)
  services/     mockGateway.ts
  store/        paymentStore.ts (Zustand)
  types/        PaymentPayload, Transaction, PaymentStatus, CardType, ...
  utils/        card, validation, format, storage
```

No `any` is used. Business logic (validation, formatting, API calls) lives in utils, hooks and services, not in JSX.

## Why Zustand

Small API, no provider or boilerplate, and the payment lifecycle is a handful of actions on one store. Redux Toolkit would be reasonable for a larger app, but the extra ceremony adds little here. Zustand also lets non-React code (the `usePayment` hook's async flow) read and update state through `getState()` without stale closures.

## Real-world payment UX handled

- **Double submission:** guarded in three places: the form's submit handler, the `usePayment` in-flight ref, and the store (`beginPayment` / `beginRetry` ignore calls while `processing`). Inputs are also disabled while processing.
- **Idempotency:** one UUID per payment, sent on every attempt. A retry updates the existing history row instead of adding a new one.
- **Slow network:** after 3s of processing, the UI says it's taking longer than usual and asks the user not to refresh.
- **Timeout:** the request is aborted after 6s. The user sees a timeout screen (distinct from a decline) with a retry option.
- **Network vs gateway errors:** `GatewayNetworkError` (and an offline check) is handled separately from gateway-returned declines. Raw error objects are never shown; all messages are friendly text.
- **Interrupted payments:** if the page is refreshed mid-payment, that transaction is marked failed on reload rather than stuck on "processing".
- **Sensitive data:** the full card number and CVV are held only in a ref in memory. localStorage stores only the card type, last 4 digits, name, amount, status and timestamps.
- **Accessibility:** every input has a visible label; errors are linked with `aria-describedby` and `aria-invalid`; focus moves to the heading of each new screen (result, processing, form); the details modal uses native `<dialog>` so focus is trapped and returned to the clicked row; skip link, 44px touch targets, reduced-motion support.
- **Responsive:** two columns on desktop (1280px), stacked on mobile (375px).

## Assumptions

- Only Visa (4…), Mastercard (51–55, 2221–2720) and Amex (34/37) are accepted; other card numbers show an error.
- Cards must pass the Luhn check. `4242 4242 4242 4242` (Visa) and `3782 822463 10005` (Amex) work for testing, with any future expiry.
- Amounts accept up to 2 decimal places and a maximum of 1,000,000.
- Attempt count includes the first attempt, so "Attempt 3 of 3" is the final try.
- On a timeout, the gateway result (which would arrive at 8s) is discarded because the request was aborted. A real system would reconcile using the transaction ID.
- Gateway outcomes are random, so repeated testing is needed to see all screens.

## Known gaps

- No automated tests (utilities were manually spot-checked).
- Deployment and GitHub push must be done by the author (see above).

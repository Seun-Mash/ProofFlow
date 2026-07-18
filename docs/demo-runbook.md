# ProofFlow demo runbook (manual, human-verified — G3)

This is a manual test procedure, not something this agent can execute or has executed. It requires two browser wallets, a human operator, and MON test funds. Treat every step as "to be confirmed by a person," never as agent-verified. See [`frontend-testing.md`](frontend-testing.md) for what actually has been agent-verified (G1) and what is blocked pending funded keys (G2).

## Prerequisites

- Two separate wallets (e.g. two MetaMask accounts, or two browser profiles), each holding testnet MON:
  - **Wallet A — freelancer**
  - **Wallet B — client**
- Both wallets added to Monad Testnet (chain ID `10143`).
- `frontend/.env` populated from `frontend/.env.example` with a real `NEXT_PUBLIC_MONAD_RPC_URL`.
- `npm run dev` running inside `frontend/`, app reachable in a browser.

## Walkthrough

1. **Connect Wallet A (freelancer).** Confirm the header shows a shortened address and the correct network. If Wallet A is on the wrong chain, confirm the wrong-network banner appears and the switch-chain action works.
2. **Create an agreement.** Go to `/create`, fill in a project title, Wallet B's address as client, an amount in MON, and a future deadline. Submit. Confirm:
   - The submit button disables during `awaiting_signature`/`confirming`.
   - On success, redirect to `/dashboard`.
   - The new agreement appears in Wallet A's dashboard with status **Created — Awaiting client funding**, showing the real on-chain agreement ID (not a placeholder).
3. **Switch to Wallet B (client).** Confirm the same agreement appears in Wallet B's dashboard (client-side listing via `getClientAgreementIds`).
4. **Fund the agreement.** From the agreement details page, fund with the exact required amount. Confirm status moves to **Funded — awaiting submission**, and the timeline shows the funding event with a real transaction hash linking to the correct MonadVision explorer page.
5. **Switch back to Wallet A.** Submit work with a delivery reference (URI/text). Confirm status moves to **Submitted — awaiting client review**, and the delivery reference renders as a link if it's a valid http(s) URL, plain text otherwise.
6. **Switch to Wallet B.** Request a revision with a revision reference. Confirm status moves to **Revision requested**, and the reason renders in the timeline.
7. **Switch to Wallet A.** Resubmit work with a new delivery reference. Confirm status returns to **Submitted — awaiting client review** and the timeline shows both the original submission and the resubmission as distinct entries (not overwritten in the UI, even though on-chain storage only keeps the latest).
8. **Switch to Wallet B.** Approve and release. Confirm status moves to **Approved — payment released**, and:
   - If the push succeeds, Wallet A's balance reflects the payment and no withdrawable-claim banner appears for Wallet A.
   - If the push fails (e.g. Wallet A is a contract that rejects the transfer), confirm the dashboard shows a "claimable" banner for Wallet A instead of asserting payment landed, and that `withdrawPayment()` succeeds when triggered.
9. **Cancellation path (separate agreement).** As Wallet A, create a second agreement and cancel it before Wallet B funds it. Confirm the cancel action is only offered to the freelancer, only while `Created`, behind a confirmation step, and the resulting status is **Cancelled**.
10. **Refresh check.** At each step above, refresh the page and confirm the exact same state re-renders — reconstructed from the contract (reads + timeline logs), not from any client-side state that would vanish on reload.
11. **Rejection/error paths.** Reject a wallet signature prompt at least once and confirm the UI reaches `rejected`, not `success` or a stuck spinner. If feasible, force an RPC failure (e.g. disconnect network) mid-transaction and confirm the UI reaches `error`/`dropped` rather than hanging silently.

## What this runbook does not cover

Load testing and multi-agreement-per-wallet volume behavior beyond a handful of agreements are out of scope for this MVP walkthrough. Mobile and QR wallet flows are not covered at all: connection is EIP-6963 browser-extension discovery only, so the walkthrough assumes both wallets are extensions in a desktop browser.

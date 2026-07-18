# ProofFlow frontend testing

This records what has actually been run and passed, what tooling produced that result, and — per the spec's three-tier Definition of Done — which claims are agent-verifiable versus which require a human to confirm. Nothing here is asserted beyond what a listed command actually demonstrated.

## Tooling

Vitest 4.1.10 + `@testing-library/react` 16.3.2 + `@testing-library/user-event` 14.6.1 + `@testing-library/jest-dom` 6.9.1, jsdom environment. Config: `frontend/vitest.config.ts`; setup: `frontend/vitest.setup.ts`.

`vitest.config.ts` does not set `test.globals: true`, so `@testing-library/react`'s automatic `afterEach(cleanup)` registration (which depends on detecting a global `afterEach`) never fires on its own. `vitest.setup.ts` registers it explicitly:

```ts
import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});
```

Without this, DOM output from one test in a file leaks into the next test in the same file — this was found and fixed during Pass 2 (it caused 7 of 8 initially-written component test files to fail with "multiple elements found" errors that were actually cross-test pollution, not real bugs).

## G1 — agent-verifiable (done, reproducible by running the commands below)

Run from inside `frontend/`:

```sh
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm test            # vitest run
npm run build       # next build
```

Current state of all four: zero TypeScript errors, zero ESLint errors/warnings, **18 test files / 111 tests passing**, and a clean production build (including the cross-directory `../shared` import — see [`frontend-architecture.md`](frontend-architecture.md)).

> Note on running the suite locally: the default parallel Vitest pool spins up one jsdom worker per file and can exhaust memory on an 8 GB machine (especially with a `next dev` server also running), surfacing as `Fatal process out of memory: Zone` worker crashes rather than test failures. Run `npm test -- --no-file-parallelism` to execute files sequentially in one worker if you hit this; the assertions themselves are unaffected.

### What the test suite covers

- **`lib/format.test.ts`** — `formatMon`, `parseMon`, `shortenHex`, `formatDeadline` (asserts the "not enforced onchain" qualifier is always present), `formatTimestamp`.
- **`lib/validation.test.ts`** — form validators: project title, client address (including case-insensitive rejection of the connected wallet's own address), amount (including rejection of more than 18 decimal places), deadline, delivery/revision references.
- **`lib/errors.test.ts`** — `decodeContractError` against real viem error classes (`ContractFunctionRevertedError` built via `encodeErrorResult` against a local test ABI with `InvalidAmount`/`NotFreelancer`, `UserRejectedRequestError`, insufficient-funds/timeout `BaseError` messages, and a generic fallback).
- **`lib/status.test.ts`** — exactly six statuses (not seven — see `CLAUDE.md`'s authoritative table), no separate "payment released" state, every enum value maps to a label, all six symbols are distinct, tone assignment (`green` only for `Completed`, `red` only for `Cancelled`).
- **`lib/contract.test.ts`** — `validateContractConfig` against the real deployment manifest: fails with the exact env-var-name message when the RPC URL is missing or empty, succeeds with the exact expected `config` object when present; asserts there is no placeholder fallback for address or chain ID.
- **`lib/chain.test.ts`** — `createMonadTestnetChain` uses the caller-supplied RPC URL (never a hardcoded one), the manifest's chain ID/name, `testnet: true`, and the correct explorer origin.
- **`lib/timeline.test.ts`** — filters logs to the requested `agreementId` and excludes events with no attributable agreement (e.g. `PaymentWithdrawn`); scans newest-first in contiguous windows never wider than the provider's 100-block `eth_getLogs` cap; stops as soon as the agreement's creation event is found; halves the window and retries the same range after a range-too-large error; propagates unrelated errors unchanged; throws `TimelineHistoryUnavailableError` (→ stored-timestamp fallback) when the creation event is never reached within the lookback budget; caches the resolved deployment block across calls instead of re-fetching it every time.
- **`hooks/useTransactionLifecycle.test.ts`** — all 12 lifecycle states, with `wagmi`'s `useWriteContract`/`useWaitForTransactionReceipt` module-mocked. Explicitly asserts `success` is reached only via a `status: "success"` receipt (never from the hash alone), that `status: "reverted"` is a distinct state from `success`, that a user rejection routes to `rejected` (never `success`), and that the 120-second no-receipt timeout produces `dropped`.
- **Component tests** (`StatusBadge`, `DeliveryLink`, `Button`, `Field`, `AgreementCard`, `DashboardEmptyState`, `ExplorerLink`, `TransactionStatus`, `CreateAgreementForm`) — status is never colour-alone; `AgreementCard` renders real (non-placeholder-shaped) field values and derives its link from the agreement ID; `ExplorerLink` builds its href from the deployment manifest's explorer origin, not a hardcoded one; `CreateAgreementForm` rejects a client address equal to the connected wallet, passes trimmed/parsed `bigint` wei amounts to the action on valid submit, disables submit mid-flight, and redirects to `/dashboard` only on `success`.
- **`components/providers/Web3Provider.test.ts`** — regression test for stale persisted connector state (the `connection.connector.getChainId is not a function` crash). Seeds `localStorage` with the exact shape wagmi persists after a prior connection — a bare `{ id, name, type, uid }` connector with no methods — then proves an `ssr: false` config auto-hydrates that method-less connector into `state.current` (the crash shape), while `buildWagmiConfig` (`ssr: true`) never adopts it at creation and leaves state clean until a controlled reconnect that rebuilds a real connector instance.

All of the above is re-run and re-verified as of this pass — not carried over as an assumption from an earlier session.

## G2 — headless integration proof (blocked, not fabricated)

The spec requires a standalone Node/viem script, run outside `npm test`, that drives the full agreement lifecycle (create → fund → submit → revise → resubmit → approve/release, plus the deferred-payment claim path) against the live Monad Testnet deployment using two funded private keys (one acting as freelancer, one as client).

**This has not been run.** No funded testnet private keys for a second party (the client role) have been supplied. Per standing instruction, this is reported as blocked rather than simulated, mocked, or otherwise presented as if it had executed against the live contract. If two funded keys are provided, the script can be written and run in a follow-up pass; until then, G2 is an open item, not a completed one.

## G3 — human-verified only (not agent-verifiable, not claimed here)

The two-wallet browser sequence (connect wallet → create agreement → fund → submit work → request revision → resubmit → approve and release, plus a deferred-payment claim) requires an actual browser with a wallet extension and real signatures. This agent has no browser and no wallet extension, and does not claim to have performed or verified this. It is documented as a manual procedure in [`demo-runbook.md`](demo-runbook.md) for a human to carry out; nothing in this document should be read as asserting that walkthrough has happened.

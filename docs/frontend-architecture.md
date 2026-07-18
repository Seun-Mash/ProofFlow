# ProofFlow frontend architecture

Pass 2 implementation record. For ownership boundaries and protected backend paths, see [`CLAUDE.md`](../CLAUDE.md). For the original Pass 1 plan this implementation follows, see [`frontend-plan.md`](frontend-plan.md).

## Workspace

`frontend/` is its own npm workspace: its own `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`. It is not part of the root `proofflow-backend` package and is not an npm workspace member of it either — the two package trees are independent, joined only by two read-only relative imports into `../shared/`.

`next.config.ts` pins `turbopack.root` to the repository root (one level above `frontend/`), not to `frontend/` itself. Turbopack scopes filesystem access to whatever directory it treats as root; scoping it to `frontend/` breaks resolution of the `../../shared/contracts` and `../../shared/deployments` imports used by `lib/contract.ts`. Pinning it explicitly (rather than leaving it to inference) also silences Next's "multiple lockfiles" warning, since `frontend/package-lock.json` and the root `package-lock.json` legitimately coexist.

Verified empirically: `npm run build` (Next.js production build via Turbopack) compiles cleanly from inside `frontend/`, including the cross-directory `shared/` imports, and never touches `contracts/`, `test/`, `scripts/`, or `hardhat.config.ts`.

## Contract artifact wiring

`lib/contract.ts` is the single point of contact with backend-owned artifacts:

- `proofFlowEscrowAbi` — re-exported from `shared/contracts/ProofFlowEscrow.ts` (read-only, imported, never edited).
- `proofFlowEscrowAddress` / `proofFlowEscrowChainId` — read from `shared/deployments/monad-testnet.json` (read-only, imported, never edited).
- `validateContractConfig(rpcUrl)` — the only place address/chainId/ABI/RPC presence is checked. It never falls back to a placeholder address, a default chain, or a hardcoded RPC URL; any missing/invalid value is collected into an `errors[]` array and `ok: false` is returned.

`lib/chain.ts` (`createMonadTestnetChain`) builds the viem `Chain` object from the manifest's chain ID plus a caller-supplied RPC URL — the RPC URL is never a literal in source, only ever `process.env.NEXT_PUBLIC_MONAD_RPC_URL` passed in from `Web3Provider`.

### Startup validation flow

`components/providers/Web3Provider.tsx` reads `NEXT_PUBLIC_MONAD_RPC_URL` from `process.env`, calls `validateContractConfig`, and only constructs a wagmi `config` (chain + connectors + transport) if validation passed. If validation fails, it renders `ConfigErrorScreen` with the collected error list instead of the app shell — the rest of the app (including every page) is unreachable until configuration is fixed.

Connectors come from EIP-6963 discovery (`multiInjectedProviderDiscovery`), which announces one named connector per installed browser wallet, plus `injected()` as a fallback for wallets that inject without announcing. `lib/wallets.ts` filters that fallback out of the picker whenever discovery found named wallets, since it would otherwise appear as a nameless duplicate; because it exists even with no wallet installed, the empty state is decided by a `getProvider()` probe rather than by its presence. No WalletConnect, and so no project id.

## Page architecture (App Router)

```text
app/
  layout.tsx                          # Web3Provider, header/nav, WrongNetworkBanner
  page.tsx                            # landing page
  create/page.tsx                     # CreateAgreementForm
  dashboard/page.tsx                  # useUserAgreements, AgreementGroup, WithdrawableBanner
  agreements/[agreementId]/page.tsx   # AgreementDetails (dynamic route, async params)
```

`agreements/[agreementId]/page.tsx` is the one dynamic (`ƒ`) route in the production build output; the other four are static shells (`○`) since all wallet/contract state is resolved client-side after mount, not at build or request time.

## Component architecture

```text
components/
  agreement/     AgreementCard, AgreementDetails, AgreementTimeline, StatusBadge,
                 DeliveryLink, FundAgreementAction, ApproveAndReleaseAction,
                 CancelUnfundedAgreementAction
  contract/      ConfigErrorScreen
  dashboard/     AgreementGroup, DashboardEmptyState, WithdrawableBanner
  forms/         CreateAgreementForm, SubmitWorkForm, RequestRevisionForm
  providers/     Web3Provider
  transaction/   TransactionStatus, ExplorerLink
  wallet/        ConnectButton, AddressPill, WrongNetworkBanner
  ui/            Button, Card, Field
```

## Hooks

- `useTransactionLifecycle` — the shared write-transaction state machine (see below). Every write action component (`FundAgreementAction`, `ApproveAndReleaseAction`, `CancelUnfundedAgreementAction`, the two forms, `WithdrawableBanner`) drives its button and status text from this hook rather than duplicating wagmi plumbing.
- `useAgreement` — loads a single agreement by ID (`useReadContract`) plus its event-log timeline (`fetchAgreementTimeline`), with a stored-state fallback if log retrieval fails (see Timeline reconstruction below).
- `useUserAgreements` — loads every agreement the connected wallet is party to: reads `getFreelancerAgreementIds` and `getClientAgreementIds`, unions and de-duplicates the ID sets, then batches all `getAgreement` reads into a single `useReadContracts` multicall (N+1 avoidance) rather than one hook call per agreement.
- `useAgreementActions` — wraps the individual write functions (`createAgreement`, `fundAgreement`, `submitWork`, `requestRevision`, `resubmitWork`, `approveAndRelease`, `withdrawPayment`, `cancelUnfundedAgreement`), each backed by `useTransactionLifecycle`.
- `useWithdrawable` — reads `withdrawable(address)` for the connected wallet to drive the dashboard's deferred-payment claim banner.

## Transaction lifecycle state machine

`useTransactionLifecycle` exposes exactly these states: `idle | simulating | simulate_error | ready | awaiting_signature | rejected | submitted | confirming | success | reverted | dropped | error`.

Two rules are load-bearing and covered by `hooks/useTransactionLifecycle.test.ts`:

1. A hash from `writeContract`'s `mutate` moves the state to `submitted`, then `confirming` — never directly to `success`.
2. `success` is reachable only when `useWaitForTransactionReceipt`'s result has `status === "success"`; `status === "reverted"` routes to `reverted`, a distinct terminal state, with the decoded custom error (via `lib/errors.ts`'s `decodeContractError`) surfaced as `errorMessage`.

A client-side 120-second timeout (`DROPPED_TIMEOUT_MS`) moves a transaction stuck in `submitted`/`confirming` to `dropped` rather than leaving the UI waiting indefinitely with no receipt.

Every write button that consumes this hook is disabled for the entire `awaiting_signature` → `submitted` → `confirming` span, preventing duplicate submissions.

## Timeline reconstruction

`lib/timeline.ts`'s `fetchAgreementTimeline(client, agreementId)`:

1. Resolves the contract's deployment block once (via the deployment transaction's receipt) and caches it at module scope for the lifetime of the page — subsequent calls for other agreement IDs reuse the cached block instead of re-fetching the receipt.
2. Scans `eth_getLogs` **newest block first** in windows no larger than `MAX_LOG_RANGE` (100 blocks), halving the window down to a `MIN_LOG_RANGE` (10-block) floor if a provider rejects a range as too large. It stops as soon as the agreement's `AgreementCreated` event is seen — at that point every earlier event has already been collected — and it never scans further back than `MAX_LOOKBACK_BLOCKS` (8,000 blocks) from the current head.
3. Filters logs client-side to the requested `agreementId` (viem cannot type a unified `args` filter across the escrow's heterogeneous event ABIs, so the filter is applied per-log inside the loop instead of at the RPC layer), de-duplicating `getBlock` timestamp lookups per block hash.
4. Excludes `PaymentWithdrawn` — it's indexed by recipient address, not `agreementId`, so it cannot be attributed to a single agreement's timeline and is deliberately left out of `TIMELINE_EVENT_NAMES`.
5. Sorts the surviving entries ascending by block timestamp.

**Why the 100-block cap and the newest-first bounded scan.** Monad Testnet's public RPC hard-caps `eth_getLogs` at a 100-block range (`toBlock - fromBlock <= 100`, RPC error code `-32614: "eth_getLogs is limited to a 100 range"`). The earlier implementation floored its chunk size at 500 blocks — above that cap — so every query failed the range check and *every* agreement fell through to the degraded fallback. Even at a valid 100-block window, a forward scan from the deployment block (now ~500k blocks behind head and growing indefinitely) would be thousands of sequential requests per page load, and worst-case for exactly the recently-created agreements a demo cares about. Scanning newest-first with early termination makes the common case a handful of requests; the `MAX_LOOKBACK_BLOCKS` budget bounds the pathological case (very old agreements) instead of hanging. A dedicated indexer would remove the constraint entirely but is out of scope for the MVP.

If the creation event isn't reached within the lookback budget, `fetchAgreementTimeline` throws `TimelineHistoryUnavailableError`; if any query fails for an unrelated reason it throws that error. Either way `useAgreement` logs the cause (`console.warn`, not a silent swallow) and falls back to `fallbackTimelineFromStoredState(agreement)` — a timeline built from the four stored timestamps (`createdAt`, `fundedAt`, `submittedAt`, `completedAt`) plus current status — and the UI marks the view as degraded (`timelineDegraded`) rather than silently showing an incomplete timeline as if it were complete.

## Status model

`lib/status.ts` implements exactly the six-value enum from `CLAUDE.md` (`Created`, `Funded`, `Submitted`, `RevisionRequested`, `Completed`, `Cancelled`) — there is no separate "payment released" state; release happens inside `approveAndRelease` and is reflected as `Completed`. Every status renders with both a distinct symbol and a plain-language label (`StatusBadge`) — colour is never the only signal, and `lib/status.test.ts` / `StatusBadge.test.tsx` assert this directly.

## No-placeholder-data rule in practice

Every value that reaches the DOM for agreement IDs, statuses, addresses, amounts, deadlines, delivery/revision references, transaction hashes, and withdrawable balances is read live from `useReadContract`/`useReadContracts`/event logs on each render — nothing is seeded into component state as a hardcoded default. A page refresh re-runs the wagmi queries from scratch and reconstructs the same state from the contract, not from any previously-held React state.

## Deadline handling

The deadline is always labelled "Target date (not enforced onchain)" wherever it's displayed (`lib/format.ts`'s `formatDeadline`). There are no countdowns and no overdue badges, since the contract never reads the deadline after creation — displaying urgency around a value the contract doesn't enforce would be misleading.

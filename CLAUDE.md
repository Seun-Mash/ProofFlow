# ProofFlow — frontend agent guide

This file documents the **frontend** ownership boundary. For backend ownership, commands, and secret handling, see [AGENTS.md](AGENTS.md).

## Ownership

Frontend work owns product interface architecture, UX/visual design, Next.js implementation, TypeScript, Tailwind CSS, wagmi/viem integration, wallet connection, contract reads/writes, transaction lifecycle feedback, responsive behaviour, accessibility, frontend testing, and production frontend deployment.

Frontend work does **not** own the Solidity contract, Hardhat configuration, deployment scripts, ABI, or deployed contract address. Do not modify backend behaviour to make the frontend easier.

## Protected backend paths (read-only, importable where noted)

```text
contracts/**
test/**
scripts/**
hardhat.config.*
shared/contracts/**        (read-only, import freely)
shared/deployments/**      (read-only, import freely)
docs/contract-interface.md
docs/backend-security.md
docs/backend-testing.md
```

Never edit these. Never edit the ABI or contract address to make an integration error disappear. If a backend issue blocks the frontend, document it in `docs/frontend-blockers.md` (function, expected behaviour, actual behaviour, proposed backend change) and continue with unblocked work.

## Repository layout

Hardhat lives at the repository root (`contracts/`, `test/`, `hardhat.config.ts`, root `package.json` is `proofflow-backend`). Per the frontend spec, the Next.js app must live in its **own workspace** (`frontend/`) with its own `package.json` and `tsconfig.json` — it must not be merged into the root Hardhat package, and `next build` must never attempt to compile Hardhat contracts/scripts/tests.

**Status: `frontend/` does not exist yet.** No Next.js/wagmi/viem scaffold has been created or installed anywhere in this repo. This is a fresh scaffold, not a migration.

## Commands

Backend (root, unchanged — see AGENTS.md): `npm install`, `npm run compile`, `npm test`, `npm run typecheck`, `npm run deploy:testnet`, `npm run verify:testnet -- <address>`, `npm run export:abi`.

Frontend (planned, inside `frontend/` once scaffolded):

- Install: `npm install` (run inside `frontend/`)
- Develop: `npm run dev`
- Lint: `npm run lint`
- Type-check: `npm run typecheck`
- Test: `npm test`
- Production build: `npm run build`

Frontend tests live inside the frontend package (co-located `*.test.tsx` or a frontend-scoped `__tests__/` directory) — never in the root `test/`, which is Hardhat's.

## Contract artifact locations

- ABI (raw): `shared/contracts/ProofFlowEscrow.abi.json`
- ABI (typed TS export, `proofFlowEscrowAbi`): `shared/contracts/ProofFlowEscrow.ts`
- Deployment manifest: `shared/deployments/monad-testnet.json` (address, chain ID, tx hash, deployer, explorer URL — **no RPC URL**, see below)
- Interface reference: `docs/contract-interface.md`

The manifest has no RPC endpoint. wagmi needs one from `NEXT_PUBLIC_MONAD_RPC_URL`, never hardcoded and never taken from memory/tutorials. See `docs/frontend-plan.md` for startup validation rules.

Wallet connection uses EIP-6963 discovery only (`multiInjectedProviderDiscovery`), which names every installed browser wallet with no project id and no third-party service. There is no WalletConnect connector and no `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` — do not reintroduce one without a reason mobile/QR connection is required.

## Design-system rules

Warm neutral canvas, charcoal typography, restrained green/amber status accents, strong typographic hierarchy, structured agreement cards, a prominent timeline, minimal Web3 jargon, high-contrast actions, controlled spacing. A text/CSS wordmark, not a generated logo.

Avoid: generic purple crypto gradients, glassmorphism, glowing borders, fake token charts/analytics, placeholder avatars, oversized empty sections, unnecessary animation, dense technical jargon, generic AI-generated copy, layout overflow, horizontal scrolling.

Status must never be communicated by colour alone. Use the single central status mapping in `docs/frontend-plan.md` (six enum values — see below).

## No-placeholder-data rule

Agreement IDs, statuses, wallet addresses, amounts, deadlines, delivery/revision references, transaction hashes, contract balances, payment-release status, and dashboard counts must **never** be hardcoded. Static examples may appear only in clearly labelled marketing/explanatory content, never as operational records. Refreshing the page must reconstruct state from the contract, not from transient React state.

## Enum correction (authoritative — verified against `docs/contract-interface.md`)

Six statuses, not seven. There is no separate "payment released" state — release happens inside `approveAndRelease`.

| Value | Enum              | Label                              |
| ----- | ----------------- | ---------------------------------- |
| 0     | Created           | Awaiting client funding            |
| 1     | Funded            | Funded — awaiting submission       |
| 2     | Submitted         | Submitted — awaiting client review |
| 3     | RevisionRequested | Revision requested                 |
| 4     | Completed         | Approved — payment released        |
| 5     | Cancelled         | Cancelled                          |

`withdrawPayment()` and `withdrawable(address)` **do** exist in the ABI (confirmed in `shared/contracts/ProofFlowEscrow.ts`), so the deferred-payment claim UI is required, not optional.

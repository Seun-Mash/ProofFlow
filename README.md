# ProofFlow

ProofFlow is a Monad Testnet milestone escrow app. A freelancer creates an agreement, the nominated client funds it with native MON, the freelancer submits, the client may request revisions, and approval releases or defers payment.

**Live demo:** https://proof-flow-blond.vercel.app/ — Monad Testnet only. MON used here has no mainnet value. Requires a browser wallet extension (connection is EIP-6963 discovery, so mobile and QR flows are not supported).

This repository holds two independent workspaces: the Hardhat backend at the repository root (below), and the Next.js frontend in [`frontend/`](frontend/). See [`CLAUDE.md`](CLAUDE.md) for the ownership boundary between them and the protected backend paths the frontend must never edit.

## Backend

State flow: `Created -> Funded -> Submitted -> Completed`, with `Created -> Cancelled` and an uncapped `Submitted -> RevisionRequested -> Submitted` loop.

Stack: Solidity 0.8.28, OpenZeppelin, TypeScript, npm, Hardhat 2, ethers v6, and Monad Testnet (chain ID 10143). Compiler target is Prague, optimizer is enabled at 200 runs, and IPFS bytecode metadata supports Sourcify.

### Backend commands

```sh
npm install
npm run compile
npm test
npm run typecheck
npm run export:abi
npm run deploy:testnet
npm run verify:testnet -- <address>
```

Copy `.env.example` to an untracked `.env`. Deployment requires `DEPLOYER_PRIVATE_KEY`; `MONAD_RPC_URL` is optional. Never expose credentials.

## Monad Testnet deployment

- Contract: `0x9213960773664CE0C9916B2600a9d05638Ac9852`
- Transaction: `0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58`
- Verified source: `https://monadvision.com/contracts/full_match/10143/0x9213960773664CE0C9916B2600a9d05638Ac9852/`
- Source verification: exact runtime bytecode match confirmed through Sourcify/MonadVision

The deployment script refuses any chain other than Monad Testnet, relies on gas estimation, confirms bytecode, and writes the real manifest.

Handoff files are under `shared/contracts`, `shared/deployments`, and [docs/contract-interface.md](docs/contract-interface.md). See [docs/backend-security.md](docs/backend-security.md) for material limitations, including indefinite funded escrow, no arbitration/refund, and client-controlled approval. This MVP is not production-ready.

## Frontend

Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + wagmi 3 + viem 2, in its own workspace under [`frontend/`](frontend/) with its own `package.json`/`tsconfig.json`. It reads the contract ABI and deployment manifest from `shared/` (read-only) and never hardcodes an RPC URL, contract address, or chain ID.

### Frontend commands

Run from inside `frontend/`:

```sh
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

Copy `frontend/.env.example` to an untracked `frontend/.env` and set `NEXT_PUBLIC_MONAD_RPC_URL` (required). Missing or invalid configuration renders a configuration-error screen instead of the app shell; it never falls back to a placeholder value. Wallet connection needs no configuration: EIP-6963 discovery names whichever wallets are installed in the browser.

See [docs/frontend-architecture.md](docs/frontend-architecture.md) for how the frontend is put together, [docs/frontend-testing.md](docs/frontend-testing.md) for what's been verified and what's still open, and [docs/demo-runbook.md](docs/demo-runbook.md) for the manual two-wallet walkthrough.

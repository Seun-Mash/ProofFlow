# ProofFlow backend plan

## Architecture

`ProofFlowEscrow` is a single-purpose native-MON escrow. Each agreement is stored by sequential ID, with wallet-to-ID indexes for direct frontend queries. No administrator, upgrade proxy, fee, arbitrary call, or owner withdrawal exists. OpenZeppelin `ReentrancyGuard` protects native-token release and deferred withdrawals.

The repository was empty, so Pass 1 selects npm and Hardhat 2. Pass 2 will use TypeScript, Solidity 0.8.28, the Prague EVM target, optimizer enabled with 200 runs, Sourcify-compatible `metadata.bytecodeHash: "ipfs"`, and OpenZeppelin Contracts. No Hardhat 3 syntax or helpers will be mixed in.

## State machine

```text
Created -> Funded -> Submitted -> Completed
   |                    |
   +-> Cancelled        +-> RevisionRequested -> Submitted
```

Only the client funds, requests revision, and approves. Only the freelancer submits, resubmits, or cancels an unfunded agreement. Completed and cancelled records have no outgoing transition. The revision loop is intentionally uncapped. The deadline is creation-time-validated display metadata and is never read by later contract logic.

## Security assumptions

- Wallet control establishes identity; there is no offchain identity verification.
- The client is trusted to approve fairly. There is no arbitration, timeout release, refund, or dispute mechanism.
- Stored strings are public and capped to limit abusive storage growth; users must store only non-sensitive references.
- Release uses checks-effects-interactions and a guarded low-level native-token transfer. If the push fails, approval still completes and the amount is credited to `withdrawable[freelancer]`; `withdrawPayment()` provides a guarded pull fallback.
- A failed pull transfer reverts and restores the credit through transaction atomicity. A zero credit reverts with `NothingToWithdraw()`.
- Self-dealing is rejected. Project titles are capped at 100 bytes; delivery and revision references are capped at 256 bytes. All must be non-empty.
- Submission and revision storage slots contain only the latest references. Historical references are reconstructed from event logs.
- Per-wallet arrays intentionally grow without pagination. Reads are practical for the MVP but may become expensive for large histories.

## Implementation sequence

1. Establish Hardhat 2 tooling and safe environment handling.
2. Implement the agreement model, authorization, state transitions, indexing, events, and guarded payment release.
3. Add comprehensive fixtures and adversarial receiver/reentrancy helpers.
4. Compile, format, test, type-check, and scan for secrets.
5. Export the exact compiled ABI and write interface/security/testing documentation.
6. Deploy with a plain Hardhat script only when a funded secure credential is available. Assert connected chain ID 10143, use gas estimation without an inflated manual limit, print the receipt details, confirm bytecode, then write a real manifest.
7. Verify with matching compiler settings and confirm manually on a supported explorer.

## Initial repository assessment

The repository was empty at planning start. There was no frontend work, selected package manager, installed Hardhat version, README, or incompatible architecture. npm and Hardhat 2 were selected for a compact, well-supported hackathon backend. Implementation is intentionally deferred until explicit approval of this plan.

## Confirmed Monad configuration

- Network: Monad Testnet
- Chain ID: `10143`
- Official public RPC used by the Hardhat guide: `https://testnet-rpc.monad.xyz`
- Verification explorer: Monadscan at `https://testnet.monadscan.com` (Sourcify/MonadVision is also supported)
- Verification status must be determined by inspecting explorer source, compiler, optimizer, ABI, and matching bytecode—not by trusting command output.
- Monad charges based on transaction gas limit behavior; deployment will rely on estimation and avoid a padded hardcoded limit.

Sourcify requires IPFS bytecode metadata. The final compiler settings will preserve Prague targeting and the project optimizer settings while including the template's required `metadata: { bytecodeHash: "ipfs" }` field. The Sourcify path does not require an explorer API key; an Etherscan-compatible key will only be exposed if Monadscan verification is selected and used.

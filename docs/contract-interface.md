# ProofFlowEscrow interface

Amounts are native MON in wei. Deadlines and timestamps are Unix seconds. Wait for a transaction receipt before treating a write as confirmed.

## Status values

| Value | Status            | Meaning                              |
| ----: | ----------------- | ------------------------------------ |
|     0 | Created           | Unfunded agreement                   |
|     1 | Funded            | Client deposited exact amount        |
|     2 | Submitted         | Latest delivery awaits client action |
|     3 | RevisionRequested | Freelancer may resubmit              |
|     4 | Completed         | Approved; payment pushed or deferred |
|     5 | Cancelled         | Unfunded agreement cancelled         |

## Writes

### `createAgreement(projectTitle, client, amount, deadline) -> uint256`

Caller: freelancer. State: creates `Created`. Value: none. Title is 1-100 bytes; client must be nonzero and different from caller; amount is nonzero; deadline is future. Emits `AgreementCreated`.

### `fundAgreement(agreementId)` payable

Caller: nominated client. Required state: `Created`. Value: exact `amount` in wei. Result: `Funded`; records `fundedAt`. Emits `AgreementFunded`.

### `submitWork(agreementId, deliveryURI)`

Caller: freelancer. Required state: `Funded`. URI: 1-256 bytes. Result: `Submitted`; overwrites latest delivery and records `submittedAt`. Emits `WorkSubmitted`.

### `requestRevision(agreementId, revisionURI)`

Caller: client. Required state: `Submitted`. URI: 1-256 bytes. Result: `RevisionRequested`; overwrites latest revision. Emits `RevisionRequested`.

### `resubmitWork(agreementId, deliveryURI)`

Caller: freelancer. Required state: `RevisionRequested`. Result: `Submitted`; overwrites latest delivery and timestamp. Emits `WorkResubmitted`.

### `approveAndRelease(agreementId)`

Caller: client. Required state: `Submitted`. Result: `Completed`; records `completedAt`; attempts to push `amount` to the freelancer. A failed push credits `withdrawable` and does not revert. Emits `PaymentDeferred` only on failed push, then `AgreementCompleted` and `PaymentReleased` in both cases.

### `withdrawPayment()`

Caller: address with nonzero `withdrawable`. Result: zeroes credit and transfers it to caller. Emits `PaymentWithdrawn`. Protected by `nonReentrant`.

### `cancelUnfundedAgreement(agreementId)`

Caller: freelancer. Required state: `Created`. Result: `Cancelled`. Emits `AgreementCancelled`.

## Reads

- `getAgreement(uint256) -> Agreement`
- `getAgreementCount() -> uint256`
- `getFreelancerAgreementIds(address) -> uint256[]`
- `getClientAgreementIds(address) -> uint256[]`
- `withdrawable(address) -> uint256`

Wallet indexes avoid scanning all agreements, at the cost of two array appends per creation and unbounded arrays for high-volume wallets.

## Errors

`InvalidAgreementId`, `ZeroAddress`, `SelfDealingNotAllowed`, `InvalidAmount`, `InvalidDeadline`, `InvalidStringLength`, `NotFreelancer`, `NotClient`, `InvalidState`, `IncorrectPayment`, `NothingToWithdraw`, and `TransferFailed`.

## Events

`AgreementCreated`, `AgreementFunded`, `WorkSubmitted`, `RevisionRequested`, `WorkResubmitted`, `AgreementCompleted`, `PaymentReleased`, `PaymentDeferred`, `PaymentWithdrawn`, and `AgreementCancelled`. Agreement IDs and relevant party addresses are indexed.

## Viem examples

```ts
const agreement = await publicClient.readContract({
  address,
  abi: proofFlowEscrowAbi,
  functionName: "getAgreement",
  args: [0n],
});
const hash = await walletClient.writeContract({
  address,
  abi: proofFlowEscrowAbi,
  functionName: "fundAgreement",
  args: [0n],
  value: agreement.amount,
  account,
});
await publicClient.waitForTransactionReceipt({ hash });
```

## Submission history from logs

Storage exposes only the latest delivery and revision. Reconstruct history chronologically from `WorkSubmitted`, `WorkResubmitted`, and `RevisionRequested` logs:

```ts
const submitted = await publicClient.getLogs({
  address,
  event: parseAbiItem(
    "event WorkSubmitted(uint256 indexed agreementId, string deliveryURI)",
  ),
  args: { agreementId },
  fromBlock: deploymentBlock,
});
```

Fetch the other two event signatures, combine the results, and sort by block number and log index.

## Deviations from the original interface

`withdrawPayment`, `withdrawable`, `PaymentDeferred`, and `PaymentWithdrawn` implement the required push-with-pull fallback. Failed approval pushes complete rather than revert. The fallback prevents a rejecting receiver from permanently blocking completion while preserving its claim.

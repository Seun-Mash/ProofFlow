import type { AbiEvent, Hash, PublicClient } from "viem";
import { proofFlowEscrowAbi, proofFlowEscrowAddress, deployment } from "./contract";
import type { TimelineEntry, TimelineEventKind } from "@/types/agreement";

/**
 * PaymentWithdrawn is indexed by recipient, not agreementId, so it can't be attributed
 * to a single agreement's history — it's shown at the dashboard level instead (see
 * the withdrawable() view function and WithdrawableBanner).
 */
const TIMELINE_EVENT_NAMES = [
  "AgreementCreated",
  "AgreementFunded",
  "WorkSubmitted",
  "RevisionRequested",
  "WorkResubmitted",
  "AgreementCompleted",
  "AgreementCancelled",
  "PaymentDeferred",
] as const;

const EVENT_TO_KIND: Record<(typeof TIMELINE_EVENT_NAMES)[number], TimelineEventKind> = {
  AgreementCreated: "created",
  AgreementFunded: "funded",
  WorkSubmitted: "submitted",
  RevisionRequested: "revisionRequested",
  WorkResubmitted: "resubmitted",
  AgreementCompleted: "completed",
  AgreementCancelled: "cancelled",
  PaymentDeferred: "paymentDeferred",
};

const EVENT_LABELS: Record<(typeof TIMELINE_EVENT_NAMES)[number], string> = {
  AgreementCreated: "Agreement created",
  AgreementFunded: "Funded by client",
  WorkSubmitted: "Work submitted",
  RevisionRequested: "Revision requested",
  WorkResubmitted: "Work resubmitted",
  AgreementCompleted: "Approved — payment released",
  AgreementCancelled: "Agreement cancelled",
  PaymentDeferred: "Payment credited for withdrawal",
};

const timelineEventAbi = proofFlowEscrowAbi.filter(
  (item): item is Extract<typeof item, { type: "event" }> =>
    item.type === "event" && (TIMELINE_EVENT_NAMES as readonly string[]).includes(item.name),
) as AbiEvent[];

/**
 * Monad Testnet's public RPC hard-caps `eth_getLogs` at a 100-block range
 * (`toBlock - fromBlock <= 100`, RPC error code -32614). MAX_LOG_RANGE stays at
 * or below that; MIN_LOG_RANGE lets the adaptive halving keep shrinking if some
 * other provider is even stricter.
 */
const MAX_LOG_RANGE = 100n;
const MIN_LOG_RANGE = 10n;

/**
 * The contract was deployed ~half a million blocks ago and the chain keeps
 * growing, so scanning from deployment in 100-block windows would be thousands
 * of sequential requests per page load. Instead we scan newest-first and stop at
 * the agreement's creation event, and only look back this far before giving up
 * and falling back to the struct's stored timestamps. Recent agreements (the
 * common case, and every agreement in a live demo) resolve in a handful of
 * requests; older ones degrade honestly rather than hanging. A proper fix is a
 * dedicated indexer, which is out of scope for the MVP.
 */
const MAX_LOOKBACK_BLOCKS = 8_000n;

/**
 * Thrown when the agreement's creation event is older than MAX_LOOKBACK_BLOCKS,
 * so a complete log-derived history can't be reconstructed within the request
 * budget. Callers fall back to the stored-timestamp timeline on this.
 */
export class TimelineHistoryUnavailableError extends Error {
  constructor(agreementId: bigint) {
    super(
      `Timeline for agreement ${agreementId} is older than the ${MAX_LOOKBACK_BLOCKS}-block ` +
        `log-reconstruction window; falling back to stored timestamps.`,
    );
    this.name = "TimelineHistoryUnavailableError";
  }
}

let cachedDeploymentBlock: bigint | null = null;

async function getDeploymentBlock(client: PublicClient): Promise<bigint> {
  if (cachedDeploymentBlock !== null) return cachedDeploymentBlock;
  const receipt = await client.getTransactionReceipt({
    hash: deployment.deploymentTransactionHash as `0x${string}`,
  });
  cachedDeploymentBlock = receipt.blockNumber;
  return receipt.blockNumber;
}

function isRangeTooLargeError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /range|limit|too many|block span|exceeds/i.test(message);
}

/**
 * Reconstructs an agreement's history purely from event logs (the contract does not
 * store a history array).
 *
 * Scans newest block first in windows no larger than the provider's `eth_getLogs`
 * range cap, halving the window on range-too-large errors. It stops as soon as the
 * agreement's `AgreementCreated` event is seen (at which point every earlier event
 * has already been collected) and bounds the scan to MAX_LOOKBACK_BLOCKS. If the
 * creation event isn't reached within that budget it throws
 * TimelineHistoryUnavailableError so the caller can fall back to stored timestamps.
 */
export async function fetchAgreementTimeline(
  client: PublicClient,
  agreementId: bigint,
): Promise<TimelineEntry[]> {
  const deploymentBlock = await getDeploymentBlock(client);
  const latestBlock = await client.getBlockNumber();

  const lookbackFloor =
    latestBlock > deploymentBlock + MAX_LOOKBACK_BLOCKS
      ? latestBlock - MAX_LOOKBACK_BLOCKS
      : deploymentBlock;

  const blockTimestamps = new Map<Hash, bigint>();
  const entries: TimelineEntry[] = [];
  let toBlock = latestBlock;
  let range = MAX_LOG_RANGE;
  let foundCreated = false;

  while (toBlock >= lookbackFloor) {
    const fromBlock = toBlock - range > lookbackFloor ? toBlock - range : lookbackFloor;

    let logs;
    try {
      logs = await client.getLogs({
        address: proofFlowEscrowAddress,
        events: timelineEventAbi,
        fromBlock,
        toBlock,
      });
    } catch (error) {
      if (isRangeTooLargeError(error) && range > MIN_LOG_RANGE) {
        range = range / 2n > MIN_LOG_RANGE ? range / 2n : MIN_LOG_RANGE;
        continue; // retry the same window with a smaller range
      }
      throw error;
    }

    for (const log of logs) {
      const eventName = log.eventName as (typeof TIMELINE_EVENT_NAMES)[number] | undefined;
      if (!eventName || !(eventName in EVENT_TO_KIND)) continue;

      const logArgs = log.args as { agreementId?: bigint };
      if (logArgs.agreementId !== agreementId) continue;

      let timestamp = blockTimestamps.get(log.blockHash);
      if (timestamp === undefined) {
        const block = await client.getBlock({ blockHash: log.blockHash });
        timestamp = block.timestamp;
        blockTimestamps.set(log.blockHash, timestamp);
      }

      entries.push({
        kind: EVENT_TO_KIND[eventName],
        label: EVENT_LABELS[eventName],
        timestamp,
        transactionHash: log.transactionHash ?? undefined,
        fromStoredState: false,
      });

      if (eventName === "AgreementCreated") foundCreated = true;
    }

    if (foundCreated) break;
    if (fromBlock === lookbackFloor) break;
    toBlock = fromBlock - 1n;
  }

  if (!foundCreated) {
    // Either the agreement predates the lookback window or its creation event
    // couldn't be reached — a partial list would misrepresent the history, so
    // signal a fall back to the complete stored-timestamp timeline instead.
    throw new TimelineHistoryUnavailableError(agreementId);
  }

  return entries.sort((a, b) => (a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0));
}

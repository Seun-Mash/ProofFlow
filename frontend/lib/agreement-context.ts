import { formatDeadline } from "@/lib/format";
import {
  AGREEMENT_STATUS,
  type Agreement,
  type AgreementRole,
  type TimelineEntry,
} from "@/types/agreement";

export interface DeadlineContext {
  label: string;
  isPast: boolean;
}

/**
 * Advisory deadline copy only. The contract stores this date but never uses it
 * to release, refund, cancel, or otherwise move an agreement.
 */
export function getDeadlineContext(
  agreement: Agreement,
  nowSeconds = BigInt(Math.floor(Date.now() / 1000)),
): DeadlineContext {
  const date = formatDeadline(agreement.deadline);
  const isPast = agreement.deadline < nowSeconds;
  const caveat = "not enforced onchain";

  if (!isPast || agreement.status === AGREEMENT_STATUS.Completed || agreement.status === AGREEMENT_STATUS.Cancelled) {
    return { label: `Target deadline: ${date} · ${caveat}`, isPast };
  }

  if (agreement.status === AGREEMENT_STATUS.Submitted) {
    return {
      label: `Past target deadline (${date}) · awaiting client approval · ${caveat}`,
      isPast,
    };
  }

  if (agreement.status === AGREEMENT_STATUS.RevisionRequested) {
    return {
      label: `Past target deadline (${date}) · revisions requested · ${caveat}`,
      isPast,
    };
  }

  if (agreement.status === AGREEMENT_STATUS.Funded) {
    return {
      label: `Past target deadline (${date}) · no work submitted yet · ${caveat}`,
      isPast,
    };
  }

  return {
    label: `Past target deadline (${date}) · awaiting client funding · ${caveat}`,
    isPast,
  };
}

/**
 * Returns only timestamps the chain can prove. Revision timing comes from the
 * existing event timeline; the Agreement struct does not store it.
 */
export function getEngagementTimestamp(
  agreement: Agreement,
  timeline: readonly TimelineEntry[] = [],
): bigint | undefined {
  if (agreement.status === AGREEMENT_STATUS.Completed) {
    if (agreement.completedAt > 0n) return agreement.completedAt;
    return findLatestTimestamp(timeline, "completed");
  }

  if (agreement.status === AGREEMENT_STATUS.RevisionRequested) {
    return findLatestTimestamp(timeline, "revisionRequested");
  }

  return undefined;
}

export function canCancelUnfundedAgreement(agreement: Agreement, role: AgreementRole): boolean {
  const isFreelancer = role === "freelancer" || role === "both";
  return isFreelancer && agreement.status === AGREEMENT_STATUS.Created && agreement.fundedAt === 0n;
}

export function shouldShowClientNudge(agreement: Agreement, role: AgreementRole): boolean {
  const isFreelancer = role === "freelancer" || role === "both";
  return isFreelancer && agreement.status === AGREEMENT_STATUS.Submitted;
}

function findLatestTimestamp(
  timeline: readonly TimelineEntry[],
  kind: TimelineEntry["kind"],
): bigint | undefined {
  let latest: bigint | undefined;
  for (const entry of timeline) {
    if (entry.kind === kind && (latest === undefined || entry.timestamp > latest)) latest = entry.timestamp;
  }
  return latest;
}

"use client";

import { useEffect, useState } from "react";
import { useConnection, useReadContract, usePublicClient } from "wagmi";
import { proofFlowEscrowAbi, proofFlowEscrowAddress } from "@/lib/contract";
import { fetchAgreementTimeline } from "@/lib/timeline";
import type { Agreement, AgreementRole, TimelineEntry } from "@/types/agreement";

function deriveRole(address: string | undefined, agreement: Agreement | undefined): AgreementRole | null {
  if (!address || !agreement) return null;
  const lower = address.toLowerCase();
  const isFreelancer = lower === agreement.freelancer.toLowerCase();
  const isClient = lower === agreement.client.toLowerCase();
  if (isFreelancer && isClient) return "both";
  if (isFreelancer) return "freelancer";
  if (isClient) return "client";
  return null;
}

/** Best-effort fallback built from the struct's own stored timestamps, used only if log reconstruction fails. */
function fallbackTimelineFromStoredState(agreement: Agreement): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  entries.push({
    kind: "created",
    label: "Agreement created",
    timestamp: agreement.createdAt,
    fromStoredState: true,
  });
  if (agreement.fundedAt > 0n) {
    entries.push({ kind: "funded", label: "Funded by client", timestamp: agreement.fundedAt, fromStoredState: true });
  }
  if (agreement.submittedAt > 0n) {
    entries.push({
      kind: "submitted",
      label: "Work submitted",
      timestamp: agreement.submittedAt,
      fromStoredState: true,
    });
  }
  if (agreement.completedAt > 0n) {
    entries.push({
      kind: "completed",
      label: "Approved — payment released",
      timestamp: agreement.completedAt,
      fromStoredState: true,
    });
  }
  return entries;
}

export function useAgreement(agreementId: bigint | undefined) {
  const { address } = useConnection();
  const publicClient = usePublicClient();

  const agreementQuery = useReadContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "getAgreement",
    args: agreementId !== undefined ? [agreementId] : undefined,
    query: { enabled: agreementId !== undefined },
  });

  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineDegraded, setTimelineDegraded] = useState(false);

  useEffect(() => {
    const agreement = agreementQuery.data as Agreement | undefined;
    if (!agreement || !publicClient || agreementId === undefined) return;

    let cancelled = false;

    async function loadTimeline() {
      setTimelineLoading(true);
      setTimelineDegraded(false);
      try {
        const entries = await fetchAgreementTimeline(publicClient!, agreementId!);
        if (cancelled) return;
        setTimeline(entries);
      } catch (error) {
        if (cancelled) return;
        // Log reconstruction can fail on transient RPC errors or when the
        // agreement is older than the log-lookback window (see lib/timeline.ts).
        // Surface why rather than swallowing it, then fall back to the struct's
        // own stored timestamps, which cover the core milestones.
        console.warn("[useAgreement] timeline log reconstruction failed; using stored timestamps", error);
        setTimelineDegraded(true);
        setTimeline(fallbackTimelineFromStoredState(agreement!));
      } finally {
        if (!cancelled) setTimelineLoading(false);
      }
    }

    loadTimeline();

    return () => {
      cancelled = true;
    };
  }, [agreementQuery.data, publicClient, agreementId]);

  const agreement = agreementQuery.data as Agreement | undefined;
  const role = deriveRole(address, agreement);

  return {
    agreement,
    role,
    isLoading: agreementQuery.isLoading,
    isError: agreementQuery.isError,
    refetch: agreementQuery.refetch,
    timeline,
    timelineLoading,
    /** True when the timeline had to fall back to the struct's own timestamps instead of full event logs. */
    timelineDegraded,
  };
}

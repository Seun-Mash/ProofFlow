"use client";

import { useMemo } from "react";
import { useConnection, useReadContract, useReadContracts } from "wagmi";
import { proofFlowEscrowAbi, proofFlowEscrowAddress } from "@/lib/contract";
import type { Agreement, AgreementWithRole } from "@/types/agreement";

/**
 * Loads every agreement the connected wallet is party to (as freelancer and/or client),
 * de-duplicating ids before the detail reads so a "both" role never fetches the same
 * agreement twice, and batches the detail reads into one multicall.
 */
export function useUserAgreements() {
  const { address } = useConnection();

  const freelancerIdsQuery = useReadContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "getFreelancerAgreementIds",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const clientIdsQuery = useReadContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "getClientAgreementIds",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const freelancerIds = useMemo(
    () => (freelancerIdsQuery.data as readonly bigint[] | undefined) ?? [],
    [freelancerIdsQuery.data],
  );
  const clientIds = useMemo(
    () => (clientIdsQuery.data as readonly bigint[] | undefined) ?? [],
    [clientIdsQuery.data],
  );

  const uniqueIds = useMemo(() => {
    const seen = new Set<string>();
    const ids: bigint[] = [];
    for (const id of [...freelancerIds, ...clientIds]) {
      const key = id.toString();
      if (seen.has(key)) continue;
      seen.add(key);
      ids.push(id);
    }
    return ids.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }, [freelancerIds, clientIds]);

  const agreementsQuery = useReadContracts({
    contracts: uniqueIds.map((id) => ({
      address: proofFlowEscrowAddress,
      abi: proofFlowEscrowAbi,
      functionName: "getAgreement",
      args: [id] as const,
    })),
    query: { enabled: uniqueIds.length > 0 },
  });

  const freelancerIdSet = useMemo(() => new Set(freelancerIds.map((id) => id.toString())), [freelancerIds]);
  const clientIdSet = useMemo(() => new Set(clientIds.map((id) => id.toString())), [clientIds]);

  const agreements: AgreementWithRole[] = useMemo(() => {
    if (!agreementsQuery.data) return [];
    return agreementsQuery.data.flatMap((result, index) => {
      if (result.status !== "success") return [];
      const agreement = result.result as unknown as Agreement;
      const id = uniqueIds[index]?.toString();
      const isFreelancer = id !== undefined && freelancerIdSet.has(id);
      const isClient = id !== undefined && clientIdSet.has(id);
      const role = isFreelancer && isClient ? "both" : isFreelancer ? "freelancer" : "client";
      return [{ agreement, role }];
    });
  }, [agreementsQuery.data, uniqueIds, freelancerIdSet, clientIdSet]);

  return {
    agreements,
    isLoading: freelancerIdsQuery.isLoading || clientIdsQuery.isLoading || agreementsQuery.isLoading,
    isError: freelancerIdsQuery.isError || clientIdsQuery.isError || agreementsQuery.isError,
    refetch: () => {
      freelancerIdsQuery.refetch();
      clientIdsQuery.refetch();
      agreementsQuery.refetch();
    },
  };
}

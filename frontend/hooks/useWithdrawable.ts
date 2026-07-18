"use client";

import { useConnection, useReadContract } from "wagmi";
import { proofFlowEscrowAbi, proofFlowEscrowAddress } from "@/lib/contract";

/** Reads the caller's pull-fallback balance credited by the push-with-pull-fallback payment pattern. */
export function useWithdrawable() {
  const { address } = useConnection();

  const query = useReadContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "withdrawable",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  return {
    amountWei: (query.data as bigint | undefined) ?? 0n,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

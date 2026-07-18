"use client";

import { useConnection, useChainId, useSwitchChain } from "wagmi";
import { proofFlowEscrowChainId, deployment } from "@/lib/contract";

export function WrongNetworkBanner() {
  const { isConnected } = useConnection();
  const chainId = useChainId();
  const { mutate: switchChain, isPending } = useSwitchChain();

  if (!isConnected || chainId === proofFlowEscrowChainId) return null;

  return (
    <div className="border-b border-accent-amber-soft bg-accent-amber-soft px-4 py-2 text-sm text-status-revision">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-1 sm:flex-row sm:items-center sm:gap-4">
        <span>
          Your wallet is connected to the wrong network. ProofFlow runs on {deployment.networkName}.
        </span>
        <button
          type="button"
          disabled={isPending}
          onClick={() => switchChain({ chainId: proofFlowEscrowChainId })}
          className="whitespace-nowrap rounded-sm border border-status-revision px-3 py-1.5 font-semibold transition-transform duration-150 hover:scale-[.96] active:scale-[.92] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Switching…" : `Switch to ${deployment.networkName}`}
        </button>
      </div>
    </div>
  );
}

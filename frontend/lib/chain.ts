import { defineChain, type Chain } from "viem";
import { deployment } from "./contract";

/** Built from the confirmed deployment manifest and a caller-supplied RPC URL — never a hardcoded fallback. */
export function createMonadTestnetChain(rpcUrl: string): Chain {
  return defineChain({
    id: deployment.chainId,
    name: deployment.networkName,
    nativeCurrency: { name: "Monad", symbol: "MON", decimals: 18 },
    rpcUrls: {
      default: { http: [rpcUrl] },
    },
    blockExplorers: {
      default: {
        name: "Monadscan",
        url: new URL(deployment.explorerUrl).origin,
      },
    },
    testnet: true,
  });
}

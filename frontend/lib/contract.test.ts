import { describe, expect, it } from "vitest";
import { validateContractConfig, proofFlowEscrowAddress, proofFlowEscrowChainId, deployment } from "./contract";

describe("validateContractConfig", () => {
  it("fails when no RPC URL is provided, and never fabricates one", () => {
    const result = validateContractConfig(undefined);
    expect(result.ok).toBe(false);
    expect(result.config).toBeNull();
    expect(result.errors.some((message) => /NEXT_PUBLIC_MONAD_RPC_URL/.test(message))).toBe(true);
  });

  it("fails on an empty-string RPC URL", () => {
    const result = validateContractConfig("");
    expect(result.ok).toBe(false);
  });

  it("succeeds with a valid RPC URL, using the real deployment manifest", () => {
    const rpcUrl = "https://example-rpc.monad.testnet";
    const result = validateContractConfig(rpcUrl);
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.config).toEqual({
      address: proofFlowEscrowAddress,
      chainId: proofFlowEscrowChainId,
      rpcUrl,
    });
  });

  it("never falls back to a placeholder address or chain ID", () => {
    expect(proofFlowEscrowAddress).toBe(deployment.contractAddress);
    expect(proofFlowEscrowChainId).toBe(deployment.chainId);
  });
});

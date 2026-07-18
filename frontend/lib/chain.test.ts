import { describe, expect, it } from "vitest";
import { createMonadTestnetChain } from "./chain";
import { deployment } from "./contract";

describe("createMonadTestnetChain", () => {
  it("builds a chain using the caller-supplied RPC URL, never a hardcoded one", () => {
    const rpcUrl = "https://caller-supplied-rpc.example";
    const chain = createMonadTestnetChain(rpcUrl);
    expect(chain.rpcUrls.default.http).toEqual([rpcUrl]);
  });

  it("uses the chain ID and name from the deployment manifest", () => {
    const chain = createMonadTestnetChain("https://caller-supplied-rpc.example");
    expect(chain.id).toBe(deployment.chainId);
    expect(chain.name).toBe(deployment.networkName);
  });

  it("marks the chain as a testnet", () => {
    const chain = createMonadTestnetChain("https://caller-supplied-rpc.example");
    expect(chain.testnet).toBe(true);
  });

  it("derives the block explorer origin from the deployment manifest", () => {
    const chain = createMonadTestnetChain("https://caller-supplied-rpc.example");
    expect(chain.blockExplorers?.default.url).toBe(new URL(deployment.explorerUrl).origin);
  });
});

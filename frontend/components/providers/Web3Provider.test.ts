import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createConfig, http, serialize, version } from "wagmi";
import { injected } from "wagmi/connectors";
import { createMonadTestnetChain } from "@/lib/chain";
import { proofFlowEscrowChainId } from "@/lib/contract";
import { buildWagmiConfig } from "./Web3Provider";

const RPC_URL = "https://testnet.example/rpc";
const STALE_UID = "stale-connector-uid";

// wagmi versions its persisted store by the package's major version and clears
// state on a version mismatch. Match it so the stale state actually survives
// hydration — that is the scenario we are guarding against.
const STORE_VERSION = Number.parseInt(version.split(".")[0] ?? "0", 10);

/**
 * Writes the exact shape wagmi persists after a wallet has been connected: the
 * connector is stored as a bare `{ id, name, type, uid }` object with no
 * methods (see `partialize` in @wagmi/core's createConfig), and `current`
 * points at it. On a later page load this is "stale" — its random `uid` no
 * longer matches any freshly-constructed connector, and it has no `getChainId`.
 */
function seedStalePersistedConnector() {
  const persisted = {
    state: {
      connections: {
        __type: "Map",
        value: [
          [
            STALE_UID,
            {
              accounts: ["0x00000000000000000000000000000000000000A1"],
              chainId: proofFlowEscrowChainId,
              connector: { id: "io.metamask", name: "MetaMask", type: "injected", uid: STALE_UID },
            },
          ],
        ],
      },
      chainId: proofFlowEscrowChainId,
      current: STALE_UID,
    },
    version: STORE_VERSION,
  };
  window.localStorage.setItem("wagmi.store", serialize(persisted));
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  window.localStorage.clear();
});

describe("buildWagmiConfig — stale persisted connector state", () => {
  it("control: an ssr:false config auto-hydrates the stale, method-less connector as current (the crash shape)", async () => {
    seedStalePersistedConnector();
    const chain = createMonadTestnetChain(RPC_URL);

    // Storage reads are async, so hydration lands on a later tick rather than at
    // creation. Without `skipHydration`, wagmi adopts the persisted state on its
    // own — no reconnect required.
    const config = createConfig({
      chains: [chain],
      ssr: false,
      connectors: [injected()],
      transports: { [chain.id]: http(RPC_URL) },
    });

    await vi.waitFor(() => expect(config.state.current).toBe(STALE_UID));

    // This is what `getConnectorClient` does before reconnect swaps in a real
    // instance. The persisted connector is a bare object, so calling
    // `getChainId()` here throws "connection.connector.getChainId is not a
    // function" — the reported error.
    const connection = config.state.connections.get(config.state.current ?? "");
    expect(connection).toBeDefined();
    expect(typeof connection?.connector.getChainId).not.toBe("function");
  });

  it("ssr:true never auto-adopts the stale connector — state stays clean until a controlled reconnect", async () => {
    seedStalePersistedConnector();

    const config = buildWagmiConfig(RPC_URL);

    // `skipHydration` (from ssr:true) means the persisted state is not read at
    // creation...
    expect(config.state.current).toBeNull();
    expect(config.state.connections.size).toBe(0);
    expect(config.state.status).toBe("disconnected");

    // ...and it stays clean across the ticks where the ssr:false config above
    // would have auto-hydrated. There is never a current connection whose
    // connector could be a method-less object.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(config.state.current).toBeNull();
    expect(config.state.connections.get(config.state.current ?? "")).toBeUndefined();
  });
});

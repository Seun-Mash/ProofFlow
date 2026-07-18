import { describe, expect, it, vi, beforeEach } from "vitest";
import type { PublicClient } from "viem";

const DEPLOYMENT_BLOCK = 100n;

function fakeClient(overrides: Record<string, unknown> = {}) {
  return {
    getTransactionReceipt: vi.fn(async () => ({ blockNumber: DEPLOYMENT_BLOCK })),
    getBlockNumber: vi.fn(async () => DEPLOYMENT_BLOCK),
    getLogs: vi.fn(async () => []),
    getBlock: vi.fn(async () => ({ timestamp: 1n })),
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetModules();
});

describe("fetchAgreementTimeline", () => {
  it("filters logs to the requested agreementId and excludes events with no known kind (e.g. PaymentWithdrawn)", async () => {
    const { fetchAgreementTimeline } = await import("./timeline");

    const logs = [
      {
        eventName: "AgreementCreated",
        args: { agreementId: 42n },
        blockHash: "0xblock1",
        transactionHash: "0xtx1",
      },
      {
        eventName: "AgreementCreated",
        args: { agreementId: 99n },
        blockHash: "0xblock2",
        transactionHash: "0xtx2",
      },
      {
        eventName: "PaymentWithdrawn",
        args: { recipient: "0x9213960773664CE0C9916B2600a9d05638Ac9852", amount: 1n },
        blockHash: "0xblock3",
        transactionHash: "0xtx3",
      },
      {
        eventName: "AgreementFunded",
        args: { agreementId: 42n },
        blockHash: "0xblock4",
        transactionHash: "0xtx4",
      },
    ];

    const blockTimestamps: Record<string, bigint> = {
      "0xblock1": 500n,
      "0xblock4": 200n,
    };

    const client = fakeClient({
      getLogs: vi.fn(async () => logs),
      getBlock: vi.fn(async ({ blockHash }: { blockHash: string }) => ({ timestamp: blockTimestamps[blockHash] })),
    });

    const entries = await fetchAgreementTimeline(client as unknown as PublicClient, 42n);

    expect(entries).toHaveLength(2);
    expect(entries[0]!.kind).toBe("funded"); // sorted ascending by timestamp
    expect(entries[1]!.kind).toBe("created");
    expect(entries.every((entry) => !entry.fromStoredState)).toBe(true);
  });

  it("scans newest-first in windows no larger than the provider's 100-block cap", async () => {
    const { fetchAgreementTimeline } = await import("./timeline");

    // Only the earliest window carries the AgreementCreated event, so the scan
    // must walk backwards through every window before it can stop.
    const getLogs = vi.fn(async ({ fromBlock }: { fromBlock: bigint }) =>
      fromBlock === 0n
        ? [{ eventName: "AgreementCreated", args: { agreementId: 1n }, blockHash: "0xb", transactionHash: "0xt" }]
        : [],
    );
    const client = fakeClient({
      getTransactionReceipt: vi.fn(async () => ({ blockNumber: 0n })),
      getBlockNumber: vi.fn(async () => 250n),
      getLogs,
    });

    await fetchAgreementTimeline(client as unknown as PublicClient, 1n);

    // 250 blocks in <=100-block windows, newest first and contiguous (each next
    // window ends one block below the previous one's start): [150,250],
    // [49,149], [0,48].
    expect(getLogs).toHaveBeenCalledTimes(3);
    expect(getLogs.mock.calls[0]![0]).toMatchObject({ fromBlock: 150n, toBlock: 250n });
    expect(getLogs.mock.calls[1]![0]).toMatchObject({ fromBlock: 49n, toBlock: 149n });
    expect(getLogs.mock.calls[2]![0]).toMatchObject({ fromBlock: 0n, toBlock: 48n });
    // No window ever exceeds the 100-block cap.
    for (const call of getLogs.mock.calls) {
      const { fromBlock, toBlock } = call![0] as { fromBlock: bigint; toBlock: bigint };
      expect(toBlock - fromBlock).toBeLessThanOrEqual(100n);
    }
  });

  it("stops scanning as soon as the agreement's creation event is found", async () => {
    const { fetchAgreementTimeline } = await import("./timeline");

    // The newest window already contains AgreementCreated, so the scan should
    // not walk any further back even though older blocks exist.
    const getLogs = vi.fn(async () => [
      { eventName: "AgreementCreated", args: { agreementId: 7n }, blockHash: "0xb", transactionHash: "0xt" },
    ]);
    const client = fakeClient({
      getTransactionReceipt: vi.fn(async () => ({ blockNumber: 0n })),
      getBlockNumber: vi.fn(async () => 100_000n),
      getLogs,
    });

    const entries = await fetchAgreementTimeline(client as unknown as PublicClient, 7n);

    expect(getLogs).toHaveBeenCalledTimes(1);
    expect(entries).toHaveLength(1);
    expect(entries[0]!.kind).toBe("created");
  });

  it("halves the window and retries the same range after a range-too-large RPC error", async () => {
    const { fetchAgreementTimeline } = await import("./timeline");

    const getLogs = vi
      .fn()
      .mockRejectedValueOnce(new Error("eth_getLogs is limited to a 100 range"))
      .mockResolvedValue([
        { eventName: "AgreementCreated", args: { agreementId: 1n }, blockHash: "0xb", transactionHash: "0xt" },
      ]);

    const client = fakeClient({
      getTransactionReceipt: vi.fn(async () => ({ blockNumber: 0n })),
      getBlockNumber: vi.fn(async () => 100n),
      getLogs,
    });

    await fetchAgreementTimeline(client as unknown as PublicClient, 1n);

    expect(getLogs).toHaveBeenCalledTimes(2);
    // First attempt uses the full 100-block window from the top...
    expect(getLogs.mock.calls[0]![0]).toMatchObject({ fromBlock: 0n, toBlock: 100n });
    // ...then it retries the same toBlock with a halved (50-block) window.
    expect(getLogs.mock.calls[1]![0]).toMatchObject({ fromBlock: 50n, toBlock: 100n });
  });

  it("propagates errors that are not range-too-large failures", async () => {
    const { fetchAgreementTimeline } = await import("./timeline");

    const client = fakeClient({
      getLogs: vi.fn().mockRejectedValue(new Error("completely unrelated failure")),
    });

    await expect(fetchAgreementTimeline(client as unknown as PublicClient, 1n)).rejects.toThrow(
      "completely unrelated failure",
    );
  });

  it("throws TimelineHistoryUnavailableError when the creation event is never reached", async () => {
    const { fetchAgreementTimeline, TimelineHistoryUnavailableError } = await import("./timeline");

    // Logs exist but none is this agreement's AgreementCreated, so a complete
    // history can't be built — the caller must fall back to stored timestamps.
    const client = fakeClient({
      getTransactionReceipt: vi.fn(async () => ({ blockNumber: 0n })),
      getBlockNumber: vi.fn(async () => 50n),
      getLogs: vi.fn(async () => [
        { eventName: "AgreementFunded", args: { agreementId: 1n }, blockHash: "0xb", transactionHash: "0xt" },
      ]),
    });

    await expect(fetchAgreementTimeline(client as unknown as PublicClient, 1n)).rejects.toBeInstanceOf(
      TimelineHistoryUnavailableError,
    );
  });

  it("caches the deployment block across calls instead of re-fetching the receipt every time", async () => {
    const { fetchAgreementTimeline } = await import("./timeline");
    const getTransactionReceipt = vi.fn(async () => ({ blockNumber: DEPLOYMENT_BLOCK }));
    const client = fakeClient({
      getTransactionReceipt,
      getLogs: vi.fn(async () => [
        { eventName: "AgreementCreated", args: { agreementId: 1n }, blockHash: "0xb1", transactionHash: "0xt1" },
        { eventName: "AgreementCreated", args: { agreementId: 2n }, blockHash: "0xb2", transactionHash: "0xt2" },
      ]),
    });

    await fetchAgreementTimeline(client as unknown as PublicClient, 1n);
    await fetchAgreementTimeline(client as unknown as PublicClient, 2n);

    expect(getTransactionReceipt).toHaveBeenCalledTimes(1);
  });
});

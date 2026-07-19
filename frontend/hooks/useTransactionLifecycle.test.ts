import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTransactionLifecycle } from "./useTransactionLifecycle";

const writeContractMock = vi.fn();
const resetWriteMock = vi.fn();

let writeContractState: {
  data: `0x${string}` | undefined;
  error: Error | null;
  isPending: boolean;
} = { data: undefined, error: null, isPending: false };

let receiptState: {
  data: { status: "success" | "reverted" } | undefined;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  error: Error | null;
} = { data: undefined, isLoading: false, isSuccess: false, isError: false, error: null };

const invalidateQueriesMock = vi.fn();
const removeQueriesMock = vi.fn();

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({
    invalidateQueries: invalidateQueriesMock,
    removeQueries: removeQueriesMock,
  }),
}));

vi.mock("wagmi", () => ({
  useWriteContract: () => ({
    mutate: writeContractMock,
    data: writeContractState.data,
    error: writeContractState.error,
    isPending: writeContractState.isPending,
    reset: resetWriteMock,
  }),
  useWaitForTransactionReceipt: () => ({
    data: receiptState.data,
    isLoading: receiptState.isLoading,
    isSuccess: receiptState.isSuccess,
    isError: receiptState.isError,
    error: receiptState.error,
  }),
}));

function idleSimulateQuery(overrides: Partial<Parameters<typeof useTransactionLifecycle>[0]["simulateQuery"]> = {}) {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  writeContractState = { data: undefined, error: null, isPending: false };
  receiptState = { data: undefined, isLoading: false, isSuccess: false, isError: false, error: null };
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useTransactionLifecycle", () => {
  it("is idle when disabled, regardless of simulate state", () => {
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery({ data: { request: {} } }), enabled: false }),
    );
    expect(result.current.state).toBe("idle");
  });

  it("is simulating while the simulate query is loading", () => {
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery({ isLoading: true }), enabled: true }),
    );
    expect(result.current.state).toBe("simulating");
  });

  it("is simulate_error when the simulate query errors, with a decoded message", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { result } = renderHook(() =>
      useTransactionLifecycle({
        simulateQuery: idleSimulateQuery({ isError: true, error: new Error("would revert") }),
        enabled: true,
      }),
    );
    expect(result.current.state).toBe("simulate_error");
    expect(result.current.errorMessage).toBeTruthy();
    vi.restoreAllMocks();
  });

  it("is ready once the simulate query has produced a request", () => {
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery({ data: { request: {} } }), enabled: true }),
    );
    expect(result.current.state).toBe("ready");
  });

  it("is awaiting_signature while the write is pending", () => {
    writeContractState.isPending = true;
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery({ data: { request: {} } }), enabled: true }),
    );
    expect(result.current.state).toBe("awaiting_signature");
  });

  it("moves to rejected when the wallet reports a user rejection, without ever claiming success", () => {
    writeContractMock.mockImplementation((_request: unknown, options?: { onError?: (e: Error) => void }) => {
      options?.onError?.(new Error("User rejected the request"));
    });
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery({ data: { request: {} } }), enabled: true }),
    );

    act(() => {
      result.current.execute();
    });

    expect(result.current.state).toBe("rejected");
    expect(result.current.errorMessage).toMatch(/rejected/i);
  });

  it("does not call the wallet when the simulate query has no request yet", () => {
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }),
    );
    act(() => {
      result.current.execute();
    });
    expect(writeContractMock).not.toHaveBeenCalled();
  });

  it("is submitted once a hash exists but no receipt has arrived", () => {
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }),
    );
    expect(result.current.state).toBe("submitted");
    expect(result.current.hash).toBe(writeContractState.data);
  });

  it("is confirming while waiting for the receipt", () => {
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    receiptState.isLoading = true;
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }),
    );
    expect(result.current.state).toBe("confirming");
  });

  it("only reaches success from a receipt with status success — never from the hash alone", () => {
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    receiptState.isSuccess = true;
    receiptState.data = { status: "success" };
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }),
    );
    expect(result.current.state).toBe("success");
  });

  it("is reverted when the receipt confirms but execution reverted, distinct from success", () => {
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    receiptState.isSuccess = true;
    receiptState.data = { status: "reverted" };
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }),
    );
    expect(result.current.state).toBe("reverted");
  });

  it("is error when the write itself fails outside of a user rejection", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    writeContractState.error = new Error("some RPC failure");
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery({ data: { request: {} } }), enabled: true }),
    );
    expect(result.current.state).toBe("error");
    vi.restoreAllMocks();
  });

  it("is error when fetching the receipt itself fails", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    receiptState.isError = true;
    receiptState.error = new Error("could not fetch receipt");
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }),
    );
    expect(result.current.state).toBe("error");
    vi.restoreAllMocks();
  });

  it("marks the transaction as dropped after the timeout when no receipt ever arrives", () => {
    vi.useFakeTimers();
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }),
    );
    expect(result.current.state).toBe("submitted");

    act(() => {
      vi.advanceTimersByTime(120_000);
    });

    expect(result.current.state).toBe("dropped");
  });

  it("drops cached contract reads once a receipt confirms success", () => {
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    receiptState.isSuccess = true;
    receiptState.data = { status: "success" };

    renderHook(() => useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }));

    expect(invalidateQueriesMock).toHaveBeenCalledTimes(1);
    expect(removeQueriesMock).toHaveBeenCalledTimes(1);
  });

  it("leaves cached reads alone while the transaction is still unconfirmed", () => {
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    receiptState.isLoading = true;

    renderHook(() => useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }));

    expect(invalidateQueriesMock).not.toHaveBeenCalled();
    expect(removeQueriesMock).not.toHaveBeenCalled();
  });

  it("does not drop cached reads when the receipt confirms a revert", () => {
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    receiptState.isSuccess = true;
    receiptState.data = { status: "reverted" };

    renderHook(() => useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }));

    expect(invalidateQueriesMock).not.toHaveBeenCalled();
    expect(removeQueriesMock).not.toHaveBeenCalled();
  });

  it("targets contract reads only, refetching mounted ones and evicting unmounted ones", () => {
    writeContractState.data = "0x842e6a274f14851f2e4d9e798a9f2d47d89775c20b9a32966c18192894cfca58";
    receiptState.isSuccess = true;
    receiptState.data = { status: "success" };

    renderHook(() => useTransactionLifecycle({ simulateQuery: idleSimulateQuery(), enabled: true }));

    type Predicate = (query: { queryKey: readonly unknown[]; isActive: () => boolean }) => boolean;
    const invalidate = invalidateQueriesMock.mock.calls[0]?.[0].predicate as Predicate;
    const remove = removeQueriesMock.mock.calls[0]?.[0].predicate as Predicate;
    const query = (key: string, active: boolean) => ({ queryKey: [key], isActive: () => active });

    // Mounted contract reads refetch in place; unmounted ones are evicted so the
    // next mount cannot paint stale rows.
    expect(invalidate(query("readContract", true))).toBe(true);
    expect(invalidate(query("readContracts", true))).toBe(true);
    expect(invalidate(query("readContract", false))).toBe(false);
    expect(remove(query("readContract", false))).toBe(true);
    expect(remove(query("readContracts", false))).toBe(true);
    expect(remove(query("readContract", true))).toBe(false);

    // Non-contract wagmi queries are never touched.
    for (const key of ["connect", "balance", "ensName", "transactionReceipt"]) {
      expect(invalidate(query(key, true))).toBe(false);
      expect(remove(query(key, false))).toBe(false);
    }
  });

  it("resets rejected/dropped flags and delegates to the underlying write reset", () => {
    writeContractMock.mockImplementation((_request: unknown, options?: { onError?: (e: Error) => void }) => {
      options?.onError?.(new Error("User rejected the request"));
    });
    const { result } = renderHook(() =>
      useTransactionLifecycle({ simulateQuery: idleSimulateQuery({ data: { request: {} } }), enabled: true }),
    );

    act(() => {
      result.current.execute();
    });
    expect(result.current.state).toBe("rejected");

    act(() => {
      result.current.reset();
    });

    expect(resetWriteMock).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe("ready");
  });
});

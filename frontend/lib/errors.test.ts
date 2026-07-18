import { describe, expect, it, vi } from "vitest";
import { encodeErrorResult, ContractFunctionRevertedError, UserRejectedRequestError, BaseError } from "viem";
import { decodeContractError } from "./errors";

const TEST_ABI = [
  {
    type: "error",
    name: "InvalidAmount",
    inputs: [],
  },
  {
    type: "error",
    name: "NotFreelancer",
    inputs: [],
  },
] as const;

function buildRevertedError(errorName: "InvalidAmount" | "NotFreelancer") {
  const data = encodeErrorResult({ abi: TEST_ABI, errorName, args: [] });
  return new ContractFunctionRevertedError({
    abi: TEST_ABI,
    data,
    functionName: "someFunction",
  });
}

describe("decodeContractError", () => {
  it("maps a known custom contract error to its plain-language message", () => {
    expect(decodeContractError(buildRevertedError("InvalidAmount"))).toBe(
      "The milestone amount must be greater than zero.",
    );
  });

  it("maps a different known custom contract error independently", () => {
    expect(decodeContractError(buildRevertedError("NotFreelancer"))).toBe(
      "Only the freelancer on this agreement can do that.",
    );
  });

  it("reports a user-rejected transaction distinctly", () => {
    const error = new UserRejectedRequestError(new Error("User rejected the request"));
    expect(decodeContractError(error)).toBe("The transaction was rejected in your wallet.");
  });

  it("gives a plain-language message for insufficient funds", () => {
    const error = new BaseError("insufficient funds for gas * price + value");
    expect(decodeContractError(error)).toMatch(/testnet MON/i);
  });

  it("gives a plain-language message for network/timeout failures", () => {
    const error = new BaseError("network request failed: timeout");
    expect(decodeContractError(error)).toMatch(/rpc/i);
  });

  it("falls back to a generic message for an unrecognized BaseError", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new BaseError("some completely unknown failure");
    expect(decodeContractError(error)).toBe(
      "Something went wrong submitting this transaction. Please try again.",
    );
    vi.restoreAllMocks();
  });

  it("falls back to a generic message for a non-BaseError value", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(decodeContractError(new Error("plain error"))).toBe(
      "Something went wrong submitting this transaction. Please try again.",
    );
    vi.restoreAllMocks();
  });
});

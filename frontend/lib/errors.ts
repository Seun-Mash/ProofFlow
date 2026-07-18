import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";

/** Mirrors the contract's custom errors (see docs/contract-interface.md). */
const CONTRACT_ERROR_MESSAGES: Record<string, string> = {
  InvalidAgreementId: "This agreement does not exist.",
  ZeroAddress: "A required wallet address is missing.",
  SelfDealingNotAllowed: "The client cannot be the same wallet as the freelancer.",
  InvalidAmount: "The milestone amount must be greater than zero.",
  InvalidDeadline: "The deadline must be in the future.",
  InvalidStringLength: "One of the text fields is empty or too long.",
  NotFreelancer: "Only the freelancer on this agreement can do that.",
  NotClient: "Only the nominated client can do that.",
  InvalidState: "This action isn't available in the agreement's current state.",
  IncorrectPayment: "The payment amount does not match the agreement.",
  NothingToWithdraw: "There is no payment currently owed to this wallet.",
  TransferFailed: "The payment transfer failed.",
  ReentrancyGuardReentrantCall: "This action is already in progress.",
};

/**
 * Translates a wagmi/viem simulate-or-write error into a plain-language message.
 * Never surfaces the raw RPC error as the only feedback; full detail is logged for debugging.
 */
export function decodeContractError(error: unknown): string {
  if (error instanceof BaseError) {
    const revertError = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revertError instanceof ContractFunctionRevertedError) {
      const errorName = revertError.data?.errorName;
      if (errorName && CONTRACT_ERROR_MESSAGES[errorName]) {
        return CONTRACT_ERROR_MESSAGES[errorName];
      }
    }

    const rejection = error.walk((e) => e instanceof UserRejectedRequestError);
    if (rejection) {
      return "The transaction was rejected in your wallet.";
    }

    const message = error.shortMessage ?? error.message ?? "";
    if (/insufficient funds/i.test(message)) {
      return "Your wallet does not have enough testnet MON to complete this transaction.";
    }
    if (/network|timeout|fetch/i.test(message)) {
      return "Could not reach the Monad Testnet RPC. Check your connection and try again.";
    }
  }

  console.error("Unhandled contract error:", error);
  return "Something went wrong submitting this transaction. Please try again.";
}

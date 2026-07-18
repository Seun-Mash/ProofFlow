"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Hash } from "viem";
import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { decodeContractError } from "@/lib/errors";

/**
 * 12-state transaction lifecycle. "success" is only reached from a receipt with
 * status === "success" — receiving a hash is never treated as confirmation.
 */
export type TransactionLifecycleState =
  | "idle"
  | "simulating"
  | "simulate_error"
  | "ready"
  | "awaiting_signature"
  | "rejected"
  | "submitted"
  | "confirming"
  | "success"
  | "reverted"
  | "dropped"
  | "error";

const DROPPED_TIMEOUT_MS = 120_000;

/**
 * Loosely-typed view of a useSimulateContract result. `ReturnType<typeof useSimulateContract>`
 * can't be used directly here because its `data` shape depends on concrete abi/functionName
 * type arguments supplied at each call site, which this shared hook doesn't have.
 */
interface SimulateQueryLike {
  data: { request: unknown } | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
}

interface UseTransactionLifecycleParams {
  simulateQuery: SimulateQueryLike;
  enabled: boolean;
}

export interface TransactionLifecycle {
  state: TransactionLifecycleState;
  hash: Hash | undefined;
  errorMessage: string | null;
  execute: () => void;
  reset: () => void;
}

/**
 * Composes simulate -> write -> wait-for-receipt into a single lifecycle state,
 * so callers never have to reason about the three underlying wagmi hooks separately.
 */
export function useTransactionLifecycle({
  simulateQuery,
  enabled,
}: UseTransactionLifecycleParams): TransactionLifecycle {
  const [rejected, setRejected] = useState(false);
  const [dropped, setDropped] = useState(false);
  const droppedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    mutate: writeContract,
    data: hash,
    error: writeError,
    isPending: isAwaitingSignature,
    reset: resetWrite,
  } = useWriteContract();

  const {
    data: receipt,
    isLoading: isConfirming,
    isSuccess,
    isError: isReceiptError,
    error: receiptError,
  } = useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    if (!hash || receipt) return;
    droppedTimer.current = setTimeout(() => setDropped(true), DROPPED_TIMEOUT_MS);
    return () => {
      if (droppedTimer.current) clearTimeout(droppedTimer.current);
    };
  }, [hash, receipt]);

  const execute = useCallback(() => {
    if (!simulateQuery.data?.request) return;
    setRejected(false);
    setDropped(false);
    writeContract(simulateQuery.data.request as Parameters<typeof writeContract>[0], {
      onError: (error) => {
        const rejectedByUser = /user rejected|denied/i.test(error.message);
        if (rejectedByUser) setRejected(true);
      },
    });
  }, [simulateQuery.data, writeContract]);

  const reset = useCallback(() => {
    setRejected(false);
    setDropped(false);
    resetWrite();
  }, [resetWrite]);

  let state: TransactionLifecycleState = "idle";
  let errorMessage: string | null = null;

  if (!enabled) {
    state = "idle";
  } else if (simulateQuery.isLoading) {
    state = "simulating";
  } else if (simulateQuery.isError) {
    state = "simulate_error";
    errorMessage = decodeContractError(simulateQuery.error);
  } else if (rejected) {
    state = "rejected";
    errorMessage = "The transaction was rejected in your wallet.";
  } else if (isAwaitingSignature) {
    state = "awaiting_signature";
  } else if (writeError) {
    state = "error";
    errorMessage = decodeContractError(writeError);
  } else if (isSuccess && receipt?.status === "success") {
    state = "success";
  } else if (isSuccess && receipt?.status === "reverted") {
    state = "reverted";
    errorMessage = "The transaction was confirmed on-chain but execution reverted.";
  } else if (isReceiptError) {
    state = "error";
    errorMessage = decodeContractError(receiptError);
  } else if (dropped) {
    state = "dropped";
    errorMessage = "The transaction was not confirmed in time and may have been dropped.";
  } else if (isConfirming) {
    state = "confirming";
  } else if (hash) {
    state = "submitted";
  } else if (simulateQuery.data?.request) {
    state = "ready";
  }

  return { state, hash, errorMessage, execute, reset };
}

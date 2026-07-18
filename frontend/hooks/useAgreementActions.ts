"use client";

import type { Address } from "viem";
import { useSimulateContract } from "wagmi";
import { proofFlowEscrowAbi, proofFlowEscrowAddress } from "@/lib/contract";
import { useTransactionLifecycle } from "./useTransactionLifecycle";

interface CreateAgreementParams {
  title: string;
  client: Address;
  amountWei: bigint;
  deadlineSeconds: bigint;
  enabled: boolean;
}

export function useCreateAgreementAction({ title, client, amountWei, deadlineSeconds, enabled }: CreateAgreementParams) {
  const simulateQuery = useSimulateContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "createAgreement",
    args: [title, client, amountWei, deadlineSeconds],
    query: { enabled },
  });
  return useTransactionLifecycle({ simulateQuery, enabled });
}

export function useFundAgreementAction(agreementId: bigint | undefined, amountWei: bigint | undefined, enabled: boolean) {
  const simulateQuery = useSimulateContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "fundAgreement",
    args: agreementId !== undefined ? [agreementId] : undefined,
    value: amountWei,
    query: { enabled: enabled && agreementId !== undefined && amountWei !== undefined },
  });
  return useTransactionLifecycle({ simulateQuery, enabled });
}

export function useSubmitWorkAction(agreementId: bigint | undefined, deliveryUri: string, enabled: boolean) {
  const simulateQuery = useSimulateContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "submitWork",
    args: agreementId !== undefined ? [agreementId, deliveryUri] : undefined,
    query: { enabled: enabled && agreementId !== undefined },
  });
  return useTransactionLifecycle({ simulateQuery, enabled });
}

export function useResubmitWorkAction(agreementId: bigint | undefined, deliveryUri: string, enabled: boolean) {
  const simulateQuery = useSimulateContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "resubmitWork",
    args: agreementId !== undefined ? [agreementId, deliveryUri] : undefined,
    query: { enabled: enabled && agreementId !== undefined },
  });
  return useTransactionLifecycle({ simulateQuery, enabled });
}

export function useRequestRevisionAction(agreementId: bigint | undefined, revisionUri: string, enabled: boolean) {
  const simulateQuery = useSimulateContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "requestRevision",
    args: agreementId !== undefined ? [agreementId, revisionUri] : undefined,
    query: { enabled: enabled && agreementId !== undefined },
  });
  return useTransactionLifecycle({ simulateQuery, enabled });
}

export function useApproveAndReleaseAction(agreementId: bigint | undefined, enabled: boolean) {
  const simulateQuery = useSimulateContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "approveAndRelease",
    args: agreementId !== undefined ? [agreementId] : undefined,
    query: { enabled: enabled && agreementId !== undefined },
  });
  return useTransactionLifecycle({ simulateQuery, enabled });
}

export function useCancelUnfundedAgreementAction(agreementId: bigint | undefined, enabled: boolean) {
  const simulateQuery = useSimulateContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "cancelUnfundedAgreement",
    args: agreementId !== undefined ? [agreementId] : undefined,
    query: { enabled: enabled && agreementId !== undefined },
  });
  return useTransactionLifecycle({ simulateQuery, enabled });
}

/** Claims any balance credited via the push-with-pull-fallback payment pattern. */
export function useWithdrawPaymentAction(enabled: boolean) {
  const simulateQuery = useSimulateContract({
    address: proofFlowEscrowAddress,
    abi: proofFlowEscrowAbi,
    functionName: "withdrawPayment",
    args: [],
    query: { enabled },
  });
  return useTransactionLifecycle({ simulateQuery, enabled });
}

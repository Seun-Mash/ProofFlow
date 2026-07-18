import type { TransactionLifecycleState } from "@/hooks/useTransactionLifecycle";
import type { Hash } from "viem";
import { ExplorerLink } from "./ExplorerLink";

const STATE_LABELS: Record<TransactionLifecycleState, string> = {
  idle: "",
  simulating: "Checking that this transaction will succeed…",
  simulate_error: "This transaction would fail.",
  ready: "Ready to send.",
  awaiting_signature: "Confirm this in your wallet…",
  rejected: "Rejected in wallet.",
  submitted: "Transaction submitted, waiting to be mined…",
  confirming: "Confirming on-chain…",
  success: "Confirmed.",
  reverted: "Transaction reverted on-chain.",
  dropped: "Transaction was not confirmed in time.",
  error: "Something went wrong.",
};

const STATE_TONE: Record<TransactionLifecycleState, string> = {
  idle: "text-ink-muted",
  simulating: "text-ink-muted",
  simulate_error: "text-accent-red",
  ready: "text-ink-muted",
  awaiting_signature: "text-status-revision",
  rejected: "text-accent-red",
  submitted: "text-status-revision",
  confirming: "text-status-revision",
  success: "text-accent-green",
  reverted: "text-accent-red",
  dropped: "text-accent-red",
  error: "text-accent-red",
};

interface TransactionStatusProps {
  state: TransactionLifecycleState;
  errorMessage: string | null;
  hash: Hash | undefined;
}

export function TransactionStatus({ state, errorMessage, hash }: TransactionStatusProps) {
  if (state === "idle") return null;

  return (
    <div
      className={`flex flex-col gap-1 text-sm ${state === "success" ? "animate-enter-up" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className={STATE_TONE[state]}>{errorMessage ?? STATE_LABELS[state]}</span>
      {hash && <ExplorerLink hash={hash} />}
    </div>
  );
}

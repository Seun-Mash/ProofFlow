"use client";

import { useEffect } from "react";
import { useWithdrawable } from "@/hooks/useWithdrawable";
import { useWithdrawPaymentAction } from "@/hooks/useAgreementActions";
import { formatMon } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { TransactionStatus } from "@/components/transaction/TransactionStatus";

/**
 * Surfaces balances credited by the push-with-pull-fallback pattern — shown when a
 * direct payment transfer failed and the freelancer must claim it manually.
 */
export function WithdrawableBanner() {
  const { amountWei, isLoading, refetch } = useWithdrawable();
  const action = useWithdrawPaymentAction(amountWei > 0n);

  useEffect(() => {
    if (action.state === "success") refetch();
  }, [action.state, refetch]);

  if (isLoading || amountWei === 0n) return null;

  return (
    <div className="flex flex-col gap-4 rounded-md border border-accent-amber/35 bg-accent-amber-soft p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="eyebrow text-status-revision">Payment ready</p>
        <p className="mt-2 text-sm text-status-revision">
          {formatMon(amountWei)} is credited to you after the automatic transfer could not complete.
        </p>
      </div>
      <div className="flex flex-col items-start gap-2 sm:items-end">
        <Button
          variant="secondary"
          onClick={action.execute}
          busy={["simulating", "awaiting_signature", "submitted", "confirming"].includes(action.state)}
          disabled={action.state === "success"}
        >
          Withdraw {formatMon(amountWei)}
        </Button>
        <TransactionStatus state={action.state} errorMessage={action.errorMessage} hash={action.hash} />
      </div>
    </div>
  );
}

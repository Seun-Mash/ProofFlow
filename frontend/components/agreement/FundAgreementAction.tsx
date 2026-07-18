"use client";

import { useEffect } from "react";
import { useFundAgreementAction } from "@/hooks/useAgreementActions";
import { Button } from "@/components/ui/Button";
import { TransactionStatus } from "@/components/transaction/TransactionStatus";
import { formatMon } from "@/lib/format";

const BUSY_STATES = ["simulating", "awaiting_signature", "submitted", "confirming"];

interface FundAgreementActionProps {
  agreementId: bigint;
  amountWei: bigint;
  onSuccess: () => void;
}

export function FundAgreementAction({ agreementId, amountWei, onSuccess }: FundAgreementActionProps) {
  const action = useFundAgreementAction(agreementId, amountWei, true);

  useEffect(() => {
    if (action.state === "success") onSuccess();
  }, [action.state, onSuccess]);

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm text-ink-muted">
        Fund this agreement with {formatMon(amountWei)} to release it to escrow.
      </p>
      <Button onClick={action.execute} busy={BUSY_STATES.includes(action.state)}>
        Fund {formatMon(amountWei)}
      </Button>
      <TransactionStatus state={action.state} errorMessage={action.errorMessage} hash={action.hash} />
    </div>
  );
}

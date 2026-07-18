"use client";

import { useEffect, useState } from "react";
import { useCancelUnfundedAgreementAction } from "@/hooks/useAgreementActions";
import { Button } from "@/components/ui/Button";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { TransactionStatus } from "@/components/transaction/TransactionStatus";

const BUSY_STATES = ["simulating", "awaiting_signature", "submitted", "confirming"];

interface CancelUnfundedAgreementActionProps {
  agreementId: bigint;
  projectTitle: string;
  onSuccess: () => void;
}

export function CancelUnfundedAgreementAction({
  agreementId,
  projectTitle,
  onSuccess,
}: CancelUnfundedAgreementActionProps) {
  const [confirming, setConfirming] = useState(false);
  const action = useCancelUnfundedAgreementAction(agreementId, true);
  const busy = BUSY_STATES.includes(action.state);

  useEffect(() => {
    if (action.state === "success") {
      onSuccess();
    }
  }, [action.state, onSuccess]);

  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="danger" onClick={() => setConfirming(true)} disabled={busy}>
        Cancel this agreement
      </Button>
      <ConfirmationDialog
        open={confirming && action.state !== "success"}
        title="Cancel this unfunded agreement?"
        description={`Agreement ${agreementId.toString()}, “${projectTitle}”. No payment has entered escrow. Cancelling permanently closes it and cannot be reversed.`}
        confirmLabel="Cancel agreement"
        busy={busy}
        onConfirm={action.execute}
        onClose={() => setConfirming(false)}
      />
      <TransactionStatus state={action.state} errorMessage={action.errorMessage} hash={action.hash} />
    </div>
  );
}

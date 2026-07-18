"use client";

import { useEffect } from "react";
import { useApproveAndReleaseAction } from "@/hooks/useAgreementActions";
import { Button } from "@/components/ui/Button";
import { TransactionStatus } from "@/components/transaction/TransactionStatus";

const BUSY_STATES = ["simulating", "awaiting_signature", "submitted", "confirming"];

interface ApproveAndReleaseActionProps {
  agreementId: bigint;
  onSuccess: () => void;
}

export function ApproveAndReleaseAction({ agreementId, onSuccess }: ApproveAndReleaseActionProps) {
  const action = useApproveAndReleaseAction(agreementId, true);

  useEffect(() => {
    if (action.state === "success") onSuccess();
  }, [action.state, onSuccess]);

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm text-ink-muted">
        Approving releases the escrowed payment to the freelancer immediately. This can&apos;t be undone.
      </p>
      <Button onClick={action.execute} busy={BUSY_STATES.includes(action.state)}>
        Approve &amp; release payment
      </Button>
      <TransactionStatus state={action.state} errorMessage={action.errorMessage} hash={action.hash} />
    </div>
  );
}

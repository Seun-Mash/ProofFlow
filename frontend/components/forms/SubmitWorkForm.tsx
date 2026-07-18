"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Field, inputClasses } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { TransactionStatus } from "@/components/transaction/TransactionStatus";
import { useSubmitWorkAction, useResubmitWorkAction } from "@/hooks/useAgreementActions";
import { validateDeliveryReference } from "@/lib/validation";

const BUSY_STATES = ["simulating", "awaiting_signature", "submitted", "confirming"];

interface SubmitWorkFormProps {
  agreementId: bigint;
  isResubmission: boolean;
  onSuccess: () => void;
}

export function SubmitWorkForm({ agreementId, isResubmission, onSuccess }: SubmitWorkFormProps) {
  const [deliveryUri, setDeliveryUri] = useState("");
  const [touched, setTouched] = useState(false);

  const validation = validateDeliveryReference(deliveryUri);

  const submitAction = useSubmitWorkAction(agreementId, deliveryUri.trim(), !isResubmission && validation.valid);
  const resubmitAction = useResubmitWorkAction(agreementId, deliveryUri.trim(), isResubmission && validation.valid);
  const action = isResubmission ? resubmitAction : submitAction;

  useEffect(() => {
    if (action.state === "success") onSuccess();
  }, [action.state, onSuccess]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (!validation.valid) return;
    action.execute();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field
        label="Delivery reference"
        htmlFor="deliveryUri"
        hint="A link or reference to the completed work (e.g. a URL to your deliverable)."
        error={touched ? validation.message : undefined}
      >
        <input
          id="deliveryUri"
          className={inputClasses}
          value={deliveryUri}
          onChange={(event) => setDeliveryUri(event.target.value)}
          placeholder="https://…"
        />
      </Field>
      <Button type="submit" busy={BUSY_STATES.includes(action.state)}>
        {isResubmission ? "Resubmit work" : "Submit work"}
      </Button>
      <TransactionStatus state={action.state} errorMessage={action.errorMessage} hash={action.hash} />
    </form>
  );
}

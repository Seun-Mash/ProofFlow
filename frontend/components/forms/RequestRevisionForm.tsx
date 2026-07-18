"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Field, inputClasses } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { TransactionStatus } from "@/components/transaction/TransactionStatus";
import { useRequestRevisionAction } from "@/hooks/useAgreementActions";
import { validateRevisionReference } from "@/lib/validation";

const BUSY_STATES = ["simulating", "awaiting_signature", "submitted", "confirming"];

interface RequestRevisionFormProps {
  agreementId: bigint;
  onSuccess: () => void;
}

export function RequestRevisionForm({ agreementId, onSuccess }: RequestRevisionFormProps) {
  const [revisionUri, setRevisionUri] = useState("");
  const [touched, setTouched] = useState(false);

  const validation = validateRevisionReference(revisionUri);
  const action = useRequestRevisionAction(agreementId, revisionUri.trim(), validation.valid);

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
        label="What needs to change?"
        htmlFor="revisionUri"
        hint="Describe the requested changes, or link to detailed feedback."
        error={touched ? validation.message : undefined}
      >
        <input
          id="revisionUri"
          className={inputClasses}
          value={revisionUri}
          onChange={(event) => setRevisionUri(event.target.value)}
          placeholder="What needs to change…"
        />
      </Field>
      <Button type="submit" variant="secondary" busy={BUSY_STATES.includes(action.state)}>
        Request revision
      </Button>
      <TransactionStatus state={action.state} errorMessage={action.errorMessage} hash={action.hash} />
    </form>
  );
}

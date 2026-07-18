"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useConnection } from "wagmi";
import type { Address } from "viem";
import { Field, inputClasses } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { TransactionStatus } from "@/components/transaction/TransactionStatus";
import { useCreateAgreementAction } from "@/hooks/useAgreementActions";
import { validateProjectTitle, validateClientAddress, validateAmount, validateDeadline } from "@/lib/validation";
import { parseMon } from "@/lib/format";

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;
const BUSY_STATES = ["simulating", "awaiting_signature", "submitted", "confirming"];

export function CreateAgreementForm() {
  const { address } = useConnection();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [client, setClient] = useState("");
  const [amount, setAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [touched, setTouched] = useState(false);

  const titleValidation = validateProjectTitle(title);
  const clientValidation = validateClientAddress(client, address);
  const amountValidation = validateAmount(amount);
  const deadlineValidation = validateDeadline(deadline);
  const allValid =
    titleValidation.valid && clientValidation.valid && amountValidation.valid && deadlineValidation.valid;

  const amountWei = amountValidation.valid ? parseMon(amount) : 0n;
  const deadlineSeconds = deadlineValidation.valid
    ? BigInt(Math.floor(new Date(deadline).getTime() / 1000))
    : 0n;

  const action = useCreateAgreementAction({
    title: title.trim(),
    client: clientValidation.valid ? (client.trim() as Address) : ZERO_ADDRESS,
    amountWei,
    deadlineSeconds,
    enabled: allValid && !!address,
  });

  useEffect(() => {
    if (action.state === "success") router.push("/dashboard");
  }, [action.state, router]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (!allValid) return;
    action.execute();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Field label="Project title" htmlFor="title" error={touched ? titleValidation.message : undefined}>
        <input
          id="title"
          className={inputClasses}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={100}
        />
      </Field>
      <Field
        label="Client wallet address"
        htmlFor="client"
        error={touched ? clientValidation.message : undefined}
      >
        <input
          id="client"
          className={inputClasses}
          value={client}
          onChange={(event) => setClient(event.target.value)}
          placeholder="0x…"
        />
      </Field>
      <Field
        label="Milestone amount (MON)"
        htmlFor="amount"
        error={touched ? amountValidation.message : undefined}
      >
        <input
          id="amount"
          className={inputClasses}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="0.0"
          inputMode="decimal"
        />
      </Field>
      <Field
        label="Deadline"
        htmlFor="deadline"
        hint="Informational only — the contract does not enforce or check this date."
        error={touched ? deadlineValidation.message : undefined}
      >
        <input
          id="deadline"
          type="date"
          className={inputClasses}
          value={deadline}
          onChange={(event) => setDeadline(event.target.value)}
        />
      </Field>
      <Button type="submit" busy={BUSY_STATES.includes(action.state)}>
        Create agreement
      </Button>
      <TransactionStatus state={action.state} errorMessage={action.errorMessage} hash={action.hash} />
    </form>
  );
}

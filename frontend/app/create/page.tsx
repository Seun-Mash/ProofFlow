"use client";

import { useConnection } from "wagmi";
import { Card } from "@/components/ui/Card";
import { CreateAgreementForm } from "@/components/forms/CreateAgreementForm";
import { ConnectButton } from "@/components/wallet/ConnectButton";

const STEPS = [
  ["01", "Define the milestone", "Set the work, client, amount, and an informational delivery date."],
  ["02", "Share with the client", "The agreement appears for the client wallet to review and fund."],
  ["03", "Deliver against escrow", "Payment stays locked until the client approves the submitted work."],
] as const;

export default function CreateAgreementPage() {
  const { isConnected } = useConnection();

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,.75fr)_minmax(32rem,1fr)]">
      <aside className="lg:sticky lg:top-8">
        <p className="eyebrow text-accent">New milestone</p>
        <h1 className="mt-4 max-w-xl font-display text-4xl font-bold leading-[1.04] tracking-[-0.045em] text-ink sm:text-5xl">
          Put clear work behind locked payment.
        </h1>
        <p className="mt-5 max-w-lg text-sm leading-6 text-ink-muted">
          You will be the freelancer on this agreement. The client funds the exact milestone amount after creation.
        </p>
        <ol className="mt-10 flex flex-col gap-6">
          {STEPS.map(([number, title, body]) => (
            <li key={number} className="grid grid-cols-[2.5rem_1fr] gap-4">
              <span className="data-value text-xs font-bold text-accent">{number}</span>
              <div>
                <h2 className="font-semibold text-ink">{title}</h2>
                <p className="mt-1 text-sm leading-6 text-ink-muted">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </aside>

      <Card className="p-6 sm:p-8">
        <div className="mb-7 border-b border-border pb-5">
          <p className="eyebrow text-ink-muted">Agreement details</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink">Create the escrow</h2>
        </div>
        {isConnected ? (
          <CreateAgreementForm />
        ) : (
          <div className="flex flex-col items-center gap-5 py-10 text-center">
            <p className="max-w-sm text-sm leading-6 text-ink-muted">
              Connect the freelancer wallet that will own this agreement.
            </p>
            <ConnectButton />
          </div>
        )}
      </Card>
    </div>
  );
}

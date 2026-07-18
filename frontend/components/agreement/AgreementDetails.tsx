"use client";

import type { ReactNode } from "react";
import { useConnection } from "wagmi";
import { useAgreement } from "@/hooks/useAgreement";
import { AGREEMENT_STATUS, type AgreementStatus } from "@/types/agreement";
import { getStatusLabel } from "@/lib/status";
import { AgreementTimeline } from "./AgreementTimeline";
import { EscrowStateBar } from "./EscrowStateBar";
import { DeliveryLink } from "./DeliveryLink";
import { FundAgreementAction } from "./FundAgreementAction";
import { ApproveAndReleaseAction } from "./ApproveAndReleaseAction";
import { CancelUnfundedAgreementAction } from "./CancelUnfundedAgreementAction";
import { Card } from "@/components/ui/Card";
import { StatusIcon, ExternalLinkIcon } from "@/components/ui/Icons";
import { AddressPill } from "@/components/wallet/AddressPill";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { SubmitWorkForm } from "@/components/forms/SubmitWorkForm";
import { RequestRevisionForm } from "@/components/forms/RequestRevisionForm";
import { deployment } from "@/lib/contract";
import { formatMon, formatTimestamp } from "@/lib/format";
import {
  canCancelUnfundedAgreement,
  getDeadlineContext,
  getEngagementTimestamp,
  shouldShowClientNudge,
} from "@/lib/agreement-context";
import { ClientNudgeCard } from "./ClientNudgeCard";

const STATUS_TEXT: Record<AgreementStatus, string> = {
  0: "text-status-neutral",
  1: "text-status-funded",
  2: "text-status-review",
  3: "text-status-revision",
  4: "text-status-released",
  5: "text-status-cancel",
};

function escrowNote(status: AgreementStatus): string {
  if (status === AGREEMENT_STATUS.Created) return "Awaiting the client deposit";
  if (status === AGREEMENT_STATUS.Completed) return "Released to the freelancer";
  if (status === AGREEMENT_STATUS.Cancelled) return "No funds entered escrow";
  return "Locked in the escrow contract";
}

export function AgreementDetails({ agreementId }: { agreementId: bigint }) {
  const { isConnected } = useConnection();
  const { agreement, role, isLoading, isError, refetch, timeline, timelineLoading, timelineDegraded } =
    useAgreement(agreementId);

  if (!isConnected) {
    return (
      <Card className="mx-auto flex max-w-lg flex-col items-center gap-5 py-12 text-center">
        <p className="eyebrow text-accent">Agreement {agreementId.toString()}</p>
        <h1 className="font-display text-2xl font-bold text-ink">Connect to view the escrow</h1>
        <p className="max-w-sm text-sm leading-6 text-ink-muted">
          The agreement is read from the live contract and is only shown to its freelancer or client.
        </p>
        <ConnectButton />
      </Card>
    );
  }

  if (isLoading) return <AgreementDetailsSkeleton />;

  if (isError || !agreement) {
    return (
      <Card className="border-accent-red/30">
        <p className="eyebrow text-accent-red">Read error</p>
        <h1 className="mt-3 font-display text-2xl font-bold text-ink">This agreement could not be loaded</h1>
        <p className="mt-2 text-sm text-ink-muted">It may not exist, or the current RPC may be unavailable.</p>
      </Card>
    );
  }

  if (!role) {
    return (
      <Card className="border-accent-red/30">
        <p className="text-sm text-accent-red">This wallet is not a party to this agreement.</p>
      </Card>
    );
  }

  const deadline = getDeadlineContext(agreement);
  const engagementTimestamp = getEngagementTimestamp(agreement, timeline);
  const showClientNudge = shouldShowClientNudge(agreement, role);

  return (
    <article className="flex flex-col gap-5">
      <header className="surface-shadow overflow-hidden rounded-lg border border-border bg-canvas-raised">
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <p className="eyebrow text-accent">Agreement {agreement.id.toString()}</p>
            <h1 className="mt-4 break-words font-display text-3xl font-bold leading-[1.05] tracking-[-0.04em] text-ink sm:text-5xl">
              {agreement.projectTitle}
            </h1>
            <div className={`mt-6 flex items-center gap-3 ${STATUS_TEXT[agreement.status]}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-current/35">
                <StatusIcon status={agreement.status} className="h-5 w-5" />
              </span>
              <p className="font-display text-lg font-bold sm:text-xl">{getStatusLabel(agreement.status)}</p>
            </div>
            {engagementTimestamp !== undefined && (
              <p className="data-value mt-2 pl-[3.25rem] text-xs text-ink-muted">
                Onchain {formatTimestamp(engagementTimestamp)}
              </p>
            )}
          </div>
          <div className="border-t border-border pt-6 lg:min-w-64 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0 lg:text-right">
            <p className="eyebrow text-ink-muted">Escrow amount</p>
            <p className="mt-2 font-display text-4xl font-bold tracking-[-0.05em] text-ink sm:text-5xl">
              {formatMon(agreement.amount).replace(" MON", "")}
              <span className="ml-2 font-mono text-sm tracking-normal text-ink-muted">MON</span>
            </p>
            <p className={`mt-2 text-sm font-medium ${STATUS_TEXT[agreement.status]}`}>
              {escrowNote(agreement.status)}
            </p>
          </div>
        </div>
      </header>

      <EscrowStateBar status={agreement.status} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-5">
          {agreement.deliveryURI && (
            <Card className="border-l-4 border-l-accent">
              <p className="eyebrow text-accent">Delivered work</p>
              <h2 className="mt-3 font-display text-xl font-bold text-ink">Submission reference</h2>
              <div className="mt-4">
                <DeliveryLink value={agreement.deliveryURI} label="Open delivered work" />
              </div>
            </Card>
          )}

          {agreement.revisionURI && (
            <Card className="bg-canvas/65 shadow-none">
              <p className="eyebrow text-status-revision">Latest revision request</p>
              <div className="mt-4">
                <DeliveryLink value={agreement.revisionURI} label="Open revision notes" copyLabel="Copy text" />
              </div>
            </Card>
          )}

          {showClientNudge && <ClientNudgeCard agreement={agreement} />}

          <Card>
            <div className="mb-5 border-b border-border pb-4">
              <p className="eyebrow text-ink-muted">Next step</p>
              <h2 className="mt-2 font-display text-xl font-bold text-ink">Move the agreement forward</h2>
            </div>
            <AgreementActions agreement={agreement} role={role} onSuccess={refetch} />
            <CancellationClarity status={agreement.status} />
          </Card>

          <Card>
            <div className="mb-5">
              <p className="eyebrow text-accent">Proof trail</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink">Agreement history</h2>
            </div>
            <AgreementTimeline entries={timeline} loading={timelineLoading} degraded={timelineDegraded} />
          </Card>
        </div>

        <aside className="surface-shadow rounded-md border border-border bg-canvas-raised p-5 lg:sticky lg:top-5">
          <p className="eyebrow text-ink-muted">Agreement facts</p>
          <dl className="mt-5 flex flex-col divide-y divide-border">
            <Fact label="Your role" value={role === "both" ? "Freelancer & client" : role} />
            <Fact label="Amount" value={formatMon(agreement.amount)} mono />
            <Fact
              label="Deadline context"
              value={deadline.label}
            />
            <div className="py-4">
              <dt className="text-xs font-semibold text-ink-muted">Freelancer</dt>
              <dd className="mt-2">
                <AddressPill address={agreement.freelancer} showActions />
              </dd>
            </div>
            <div className="py-4">
              <dt className="text-xs font-semibold text-ink-muted">Client</dt>
              <dd className="mt-2">
                <AddressPill address={agreement.client} showActions />
              </dd>
            </div>
          </dl>
          <a
            href={deployment.explorerUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent underline decoration-accent/35 underline-offset-4"
          >
            View escrow contract
            <ExternalLinkIcon className="h-4 w-4" />
          </a>
        </aside>
      </div>
    </article>
  );
}

function Fact({ label, value, note, mono = false }: { label: string; value: string; note?: string; mono?: boolean }) {
  return (
    <div className="py-4 first:pt-0">
      <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
      <dd className={`mt-1.5 text-sm capitalize text-ink ${mono ? "data-value" : ""}`}>{value}</dd>
      {note && <p className="mt-1 text-xs leading-5 text-ink-faint">{note}</p>}
    </div>
  );
}

function AgreementDetailsSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Loading agreement">
      <div className="h-72 rounded-lg border border-border bg-canvas-raised" />
      <div className="h-32 rounded-md border border-border bg-canvas-raised" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="h-96 rounded-md border border-border bg-canvas-raised" />
        <div className="h-80 rounded-md border border-border bg-canvas-raised" />
      </div>
    </div>
  );
}

function AgreementActions({
  agreement,
  role,
  onSuccess,
}: {
  agreement: NonNullable<ReturnType<typeof useAgreement>["agreement"]>;
  role: NonNullable<ReturnType<typeof useAgreement>["role"]>;
  onSuccess: () => void;
}): ReactNode {
  const { status, id, amount, projectTitle } = agreement;
  const isClient = role === "client" || role === "both";
  const isFreelancer = role === "freelancer" || role === "both";

  if (status === AGREEMENT_STATUS.Created) {
    const canCancel = canCancelUnfundedAgreement(agreement, role);
    if (isClient && !canCancel) {
      return <FundAgreementAction agreementId={id} amountWei={amount} onSuccess={onSuccess} />;
    }
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-6 text-ink-muted">The client acts next by funding this milestone.</p>
        {isClient && <FundAgreementAction agreementId={id} amountWei={amount} onSuccess={onSuccess} />}
        {canCancel && (
          <CancelUnfundedAgreementAction
            agreementId={id}
            projectTitle={projectTitle}
            onSuccess={onSuccess}
          />
        )}
      </div>
    );
  }

  if (status === AGREEMENT_STATUS.Funded) {
    if (isFreelancer) return <SubmitWorkForm agreementId={id} isResubmission={false} onSuccess={onSuccess} />;
    return <p className="text-sm text-ink-muted">The freelancer acts next by submitting the completed work.</p>;
  }

  if (status === AGREEMENT_STATUS.Submitted) {
    if (isClient) {
      return (
        <div className="flex flex-col gap-6">
          <ApproveAndReleaseAction agreementId={id} onSuccess={onSuccess} />
          <div className="border-t border-border pt-6">
            <RequestRevisionForm agreementId={id} onSuccess={onSuccess} />
          </div>
        </div>
      );
    }
    return <p className="text-sm text-ink-muted">The client acts next by reviewing your submission.</p>;
  }

  if (status === AGREEMENT_STATUS.RevisionRequested) {
    if (isFreelancer) return <SubmitWorkForm agreementId={id} isResubmission onSuccess={onSuccess} />;
    return <p className="text-sm text-ink-muted">The freelancer acts next by addressing the feedback and resubmitting.</p>;
  }

  if (status === AGREEMENT_STATUS.Completed) {
    return <p className="text-sm font-medium text-accent-green">Complete. The escrowed payment has been released.</p>;
  }

  return <p className="text-sm text-accent-red">This agreement closed before funding. No payment was locked.</p>;
}

function CancellationClarity({ status }: { status: AgreementStatus }) {
  const isFundedAndOpen =
    status === AGREEMENT_STATUS.Funded ||
    status === AGREEMENT_STATUS.Submitted ||
    status === AGREEMENT_STATUS.RevisionRequested;

  if (!isFundedAndOpen) return null;

  return (
    <p className="mt-6 border-t border-border pt-4 text-xs leading-5 text-ink-faint">
      Funded agreements can&apos;t be cancelled in this MVP — funds release only on client approval.
    </p>
  );
}

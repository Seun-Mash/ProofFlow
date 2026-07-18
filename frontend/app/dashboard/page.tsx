/* eslint-disable @next/next/no-img-element -- supplied decorative SVG is intentionally served as-is */
"use client";

import Link from "next/link";
import { useConnection } from "wagmi";
import { useUserAgreements } from "@/hooks/useUserAgreements";
import { AGREEMENT_STATUS } from "@/types/agreement";
import { AgreementGroup } from "@/components/dashboard/AgreementGroup";
import { DashboardEmptyState } from "@/components/dashboard/DashboardEmptyState";
import { WithdrawableBanner } from "@/components/dashboard/WithdrawableBanner";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";
import { EscrowStateBar } from "@/components/agreement/EscrowStateBar";

export default function DashboardPage() {
  const { isConnected } = useConnection();
  const { agreements, isLoading, isError, refetch } = useUserAgreements();

  if (!isConnected) {
    return (
      <section className="relative isolate -my-8 min-h-[calc(100vh-4.5rem)] overflow-hidden py-20 sm:-my-12 sm:py-28">
        <img
          src="/threads-bg.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-[.08]"
        />
        <div className="relative z-10 max-w-4xl">
          <p className="eyebrow text-accent">Connect to continue</p>
          <h1 className="text-balance mt-5 max-w-3xl font-display text-5xl font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-7xl">
            Your agreement workspace begins with your wallet.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-ink-muted">
            Connect to read your live milestones, escrow movement, and next actions directly from Monad Testnet.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <ConnectButton />
            <Link href="/" className={buttonClasses("secondary")}>
              How ProofFlow works
            </Link>
          </div>

          <div className="mt-16 max-w-3xl rounded-lg border border-border bg-canvas-raised/75 p-3 sm:p-5">
            <div className="mb-4 px-1">
              <p className="eyebrow text-ink-muted">Workflow preview</p>
              <p className="mt-2 text-sm text-ink-muted">
                Your agreements appear here once your wallet is connected.
              </p>
            </div>
            <div className="opacity-65">
              <EscrowStateBar status={AGREEMENT_STATUS.Created} preview />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (isLoading) return <DashboardSkeleton />;

  if (isError) {
    return (
      <Card className="flex flex-col gap-4 border-accent-red/30">
        <p className="eyebrow text-accent-red">Read error</p>
        <h1 className="font-display text-2xl font-bold text-ink">Your agreements could not be loaded</h1>
        <p className="text-sm text-ink-muted">The connected RPC may be temporarily unavailable.</p>
        <button type="button" onClick={() => refetch()} className="w-fit text-sm font-semibold text-accent underline">
          Try again
        </button>
      </Card>
    );
  }

  const needsAttention = agreements.filter(
    ({ agreement }) =>
      agreement.status === AGREEMENT_STATUS.Submitted ||
      agreement.status === AGREEMENT_STATUS.RevisionRequested,
  );
  const active = agreements.filter(
    ({ agreement }) =>
      agreement.status === AGREEMENT_STATUS.Created || agreement.status === AGREEMENT_STATUS.Funded,
  );
  const closed = agreements.filter(
    ({ agreement }) =>
      agreement.status === AGREEMENT_STATUS.Completed || agreement.status === AGREEMENT_STATUS.Cancelled,
  );

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-5 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-accent">Workspace</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-[-0.04em] text-ink sm:text-5xl">
            Your agreements
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted">
            Live milestone state, escrow movement, and the next action for this wallet.
          </p>
        </div>
        <Link href="/create" className={buttonClasses("primary")}>
          Create agreement
        </Link>
      </header>
      <WithdrawableBanner />
      {agreements.length === 0 ? (
        <DashboardEmptyState />
      ) : (
        <>
          <AgreementGroup title="Needs your attention" items={needsAttention} />
          <AgreementGroup title="In progress" items={active} />
          <AgreementGroup title="Closed" items={closed} />
        </>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-10" aria-label="Loading your agreements">
      <div className="h-32 rounded-md bg-canvas-raised" />
      {[0, 1].map((group) => (
        <div key={group} className="space-y-4">
          <div className="h-7 w-48 rounded-sm bg-canvas-raised" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((card) => (
              <div key={card} className="h-60 rounded-md border border-border bg-canvas-raised" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

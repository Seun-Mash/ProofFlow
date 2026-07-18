/* eslint-disable @next/next/no-img-element -- supplied decorative SVG is intentionally served as-is */
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { LandingEscrowDemo } from "@/components/marketing/LandingEscrowDemo";
import { deployment } from "@/lib/contract";

const FLOW = [
  ["01", "Fund", "The client locks the agreed MON amount in the escrow contract."],
  ["02", "Submit", "The freelancer attaches a delivery reference for the client to review."],
  ["03", "Approve", "Approval completes the agreement and releases payment in one transaction."],
] as const;

export default function LandingPage() {
  return (
    <div>
      <section
        data-surface="landing"
        className="relative isolate overflow-hidden border-b border-border px-5 pb-28 pt-36 sm:px-8 sm:pb-32 sm:pt-40"
      >
        <img
          src="/threads-bg.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-70"
        />
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <div className="max-w-4xl">
            <p className="eyebrow text-accent">Milestone escrow · Monad Testnet</p>
            <h1 className="text-balance mt-6 font-display text-5xl font-bold leading-[.98] tracking-[-0.035em] [word-spacing:.035em] text-ink sm:text-7xl lg:text-[6.7rem]">
              A clear thread from agreed work to released payment.
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-7 text-ink-muted sm:text-lg">
              ProofFlow gives freelancers and clients one live, onchain milestone record: funded, delivered, reviewed,
              and paid.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/create" className={buttonClasses("primary")}>
                Create an agreement
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link href="/dashboard" className={buttonClasses("secondary")}>
                View your agreements
              </Link>
            </div>
          </div>
          <div className="mt-20 max-w-4xl rounded-lg border border-border bg-canvas-raised/70 p-3 shadow-[0_24px_80px_-48px_rgba(44,212,192,.45)] sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-4 px-1">
              <p className="eyebrow text-ink-muted">The ProofFlow signature</p>
              <p className="hidden text-xs text-ink-faint sm:block">Locked work, visible progress, released payment</p>
            </div>
            <LandingEscrowDemo />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-28 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[.65fr_1.35fr]">
          <div>
            <p className="eyebrow text-accent">One milestone, three moves</p>
            <h2 className="text-balance mt-4 font-display text-4xl font-bold tracking-[-0.045em] text-ink sm:text-5xl">
              The contract keeps the sequence legible.
            </h2>
          </div>
          <ol className="border-t border-border">
            {FLOW.map(([number, title, body]) => (
              <li key={number} className="grid gap-4 border-b border-border py-7 sm:grid-cols-[4rem_9rem_1fr] sm:items-start">
                <span className="data-value text-xs font-bold text-accent">{number}</span>
                <h3 className="font-display text-2xl font-bold text-ink">{title}</h3>
                <p className="max-w-xl text-sm leading-6 text-ink-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-y border-border bg-canvas-raised px-5 py-28 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-end">
          <div>
            <p className="eyebrow text-status-released">Why onchain</p>
            <h2 className="text-balance mt-4 font-display text-4xl font-bold tracking-[-0.045em] text-ink sm:text-6xl">
              Release is a contract outcome, not a promise in a chat.
            </h2>
          </div>
          <div className="lg:pb-2">
            <p className="max-w-xl text-base leading-7 text-ink-muted">
              Both parties see the same milestone state. Funds are locked before delivery, revisions remain part of
              the proof trail, and completion releases the escrowed amount to the freelancer.
            </p>
            <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-border px-4 py-2">
              <span className="h-2 w-2 rounded-full bg-status-released" aria-hidden="true" />
              <span className="data-value text-xs text-ink">{deployment.networkName}</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 text-xs leading-5 text-ink-muted sm:px-8 md:flex-row md:items-end md:justify-between">
        <p className="max-w-2xl">
          ProofFlow is a testnet prototype. MON used here has no mainnet value. Verify wallet prompts and contract
          details before signing.
        </p>
        <p className="data-value shrink-0">Built for Monad Testnet</p>
      </footer>
    </div>
  );
}

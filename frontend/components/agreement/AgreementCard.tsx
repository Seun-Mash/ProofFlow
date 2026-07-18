import Link from "next/link";
import type { AgreementWithRole } from "@/types/agreement";
import { StatusBadge } from "./StatusBadge";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { formatMon, formatTimestamp } from "@/lib/format";
import { getDeadlineContext, getEngagementTimestamp } from "@/lib/agreement-context";

export function AgreementCard({ agreement, role }: AgreementWithRole) {
  const deadline = getDeadlineContext(agreement);
  const engagementTimestamp = getEngagementTimestamp(agreement);

  return (
    <Link
      href={`/agreements/${agreement.id.toString()}`}
      className="surface-shadow group flex min-w-0 flex-col gap-5 rounded-md border border-border bg-canvas-raised p-5 transition-[transform,border-color] duration-180 ease-out hover:translate-y-[-2px] hover:border-accent focus-visible:border-accent"
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow text-ink-faint">Agreement {agreement.id.toString()}</p>
          <h3 className="mt-2 break-words font-display text-xl font-bold leading-tight text-ink">
            {agreement.projectTitle}
          </h3>
        </div>
        <ArrowRightIcon className="mt-1 h-5 w-5 shrink-0 text-ink-muted transition-[transform,color] duration-180 group-hover:translate-x-1 group-hover:text-accent" />
      </div>
      <div className="self-start">
        <StatusBadge status={agreement.status} />
        {engagementTimestamp !== undefined && (
          <p className="data-value mt-2 text-xs text-ink-muted">Recorded {formatTimestamp(engagementTimestamp)}</p>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs">
        <div>
          <dt className="text-ink-muted">Amount</dt>
          <dd className="data-value mt-1 whitespace-nowrap text-ink tabular-nums">{formatMon(agreement.amount)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Your role</dt>
          <dd className="mt-1 capitalize text-ink">{role === "both" ? "Freelancer & client" : role}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-ink-muted">Deadline context</dt>
          <dd className={`mt-1 leading-5 ${deadline.isPast ? "text-status-revision" : "text-ink-faint"}`}>
            {deadline.label}
          </dd>
        </div>
      </dl>
    </Link>
  );
}

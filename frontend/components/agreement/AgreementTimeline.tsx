import type { TimelineEntry } from "@/types/agreement";
import { formatTimestamp } from "@/lib/format";
import { ExplorerLink } from "@/components/transaction/ExplorerLink";

interface AgreementTimelineProps {
  entries: TimelineEntry[];
  loading: boolean;
  degraded: boolean;
}

function entryTone(kind: TimelineEntry["kind"]): string {
  if (kind === "completed" || kind === "paymentWithdrawn") return "border-status-released bg-status-released";
  if (kind === "cancelled") return "border-status-cancel bg-status-cancel";
  if (kind === "revisionRequested") return "border-status-revision bg-status-revision";
  return "border-accent bg-canvas-raised";
}

export function AgreementTimeline({ entries, loading, degraded }: AgreementTimelineProps) {
  if (loading) {
    return (
      <div className="space-y-4" aria-label="Loading history">
        {[0, 1, 2].map((item) => (
          <div key={item} className="flex animate-pulse gap-4">
            <span className="h-3 w-3 rounded-full bg-border" />
            <span className="h-10 flex-1 rounded-sm bg-canvas" />
          </div>
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return <p className="text-sm text-ink-muted">No onchain history is available yet.</p>;
  }

  return (
    <div>
      {degraded && (
        <div className="mb-6 rounded-sm border border-accent-amber/30 bg-accent-amber-soft px-4 py-3 text-xs leading-5 text-status-revision">
          This RPC did not return the full event-log history. The key dates below are reconstructed from agreement
          state and remain clearly marked by the absence of transaction links.
        </div>
      )}
      <ol className="relative">
        <span className="absolute bottom-4 left-[7px] top-3 w-px bg-border" aria-hidden="true" />
        {entries.map((entry, index) => (
          <li
            key={`${entry.kind}-${entry.timestamp.toString()}-${index}`}
            className="animate-enter-up relative grid grid-cols-[1rem_minmax(0,1fr)] gap-4 pb-6 last:pb-0"
            style={{ animationDelay: `${index * 40}ms` }}
          >
            <span
              className={`relative z-10 mt-1 h-4 w-4 rounded-full border-2 ${entryTone(entry.kind)}`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{entry.label}</p>
              <p className="data-value mt-1 text-xs text-ink-muted">{formatTimestamp(entry.timestamp)}</p>
              {entry.transactionHash && (
                <div className="mt-1">
                  <ExplorerLink hash={entry.transactionHash} />
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

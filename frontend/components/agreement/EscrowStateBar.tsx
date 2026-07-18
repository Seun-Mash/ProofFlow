import type { AgreementStatus } from "@/types/agreement";
import { AGREEMENT_STATUS } from "@/types/agreement";
import { StatusIcon } from "@/components/ui/Icons";

const STEPS = ["Created", "Funded", "Submitted", "Reviewed", "Completed"] as const;

function currentStep(status: AgreementStatus): number {
  if (status === AGREEMENT_STATUS.Completed) return 4;
  if (status === AGREEMENT_STATUS.RevisionRequested) return 3;
  if (status === AGREEMENT_STATUS.Submitted) return 2;
  if (status === AGREEMENT_STATUS.Funded) return 1;
  return 0;
}

export function EscrowStateBar({
  status,
  animated = false,
  preview = false,
}: {
  status: AgreementStatus;
  animated?: boolean;
  preview?: boolean;
}) {
  const current = currentStep(status);
  const cancelled = status === AGREEMENT_STATUS.Cancelled;
  const complete = status === AGREEMENT_STATUS.Completed;

  return (
    <section
      className={`rounded-md border border-border bg-canvas-raised px-4 py-5 sm:px-6 ${
        animated ? "escrow-state-bar--animated" : ""
      }`}
      aria-label={preview ? "Escrow workflow preview" : `Escrow progress: ${cancelled ? "cancelled" : STEPS[current]}`}
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="eyebrow text-ink-muted">Escrow state</p>
        <div
          className={`flex items-center gap-2 text-xs font-semibold ${
            preview
              ? "text-ink-faint"
              : cancelled
                ? "text-status-cancel"
                : complete
                  ? "text-status-released"
                  : "text-accent"
          }`}
        >
          <StatusIcon status={preview ? AGREEMENT_STATUS.Created : status} className="h-4 w-4" />
          {preview ? "Preview" : cancelled ? "Cancelled" : complete ? "Funds released" : "Funds locked"}
        </div>
      </div>
      <div className="relative">
        <div className="absolute left-3 right-3 top-3 h-px bg-border" aria-hidden="true" />
        <div
          className={`escrow-state-bar__fill absolute left-3 top-3 h-px origin-left ${
            cancelled ? "bg-status-cancel" : complete ? "bg-status-released" : "bg-accent"
          }`}
          style={{ width: "calc(100% - 1.5rem)", transform: `scaleX(${preview ? 0 : current / 4})` }}
          aria-hidden="true"
        />
        <ol className="relative grid grid-cols-5">
          {STEPS.map((step, index) => {
            const reached = !preview && !cancelled && index <= current;
            const active = !preview && !cancelled && index === current;
            return (
              <li key={step} className="flex min-w-0 flex-col items-center gap-2 text-center">
                <span
                  className={`escrow-state-bar__node flex h-6 w-6 items-center justify-center rounded-full border ${
                    active
                      ? complete
                        ? "border-status-released bg-status-released text-accent-on"
                        : "border-accent bg-accent text-accent-on"
                      : reached
                        ? "border-accent bg-canvas-raised text-accent"
                        : "border-border bg-canvas-raised text-ink-faint"
                  }`}
                  aria-current={active ? "step" : undefined}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                </span>
                <span
                  className={`hidden text-[10px] font-semibold sm:block ${
                    active ? "text-ink" : "text-ink-muted"
                  }`}
                >
                  {step}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

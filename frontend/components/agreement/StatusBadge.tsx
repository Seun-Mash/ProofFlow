import type { AgreementStatus } from "@/types/agreement";
import { AGREEMENT_STATUS_LABELS, AGREEMENT_STATUS_TONE } from "@/lib/status";
import { StatusIcon } from "@/components/ui/Icons";

const TONE_CLASSES = {
  neutral: "border-status-neutral/35 bg-canvas",
  funded: "border-status-funded/35 bg-accent-soft",
  review: "border-status-review/35 bg-accent-amber-soft",
  revision: "border-status-revision/35 bg-accent-amber-soft",
  released: "border-status-released/35 bg-accent-green-soft",
  cancel: "border-status-cancel/35 bg-accent-red-soft",
} as const;

const ICON_CLASSES = {
  neutral: "text-status-neutral",
  funded: "text-status-funded",
  review: "text-status-review",
  revision: "text-status-revision",
  released: "text-status-released",
  cancel: "text-status-cancel",
} as const;

export function StatusBadge({ status }: { status: AgreementStatus }) {
  const tone = AGREEMENT_STATUS_TONE[status];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${TONE_CLASSES[tone]}`}
    >
      <StatusIcon status={status} className={`h-3.5 w-3.5 shrink-0 ${ICON_CLASSES[tone]}`} />
      <span className="text-ink">{AGREEMENT_STATUS_LABELS[status]}</span>
    </span>
  );
}

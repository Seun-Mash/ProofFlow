import type { AgreementStatus } from "@/types/agreement";

/** The single central status mapping. Never expose the raw numeric enum to users. */
export const AGREEMENT_STATUS_LABELS: Record<AgreementStatus, string> = {
  0: "Awaiting client funding",
  1: "Milestone funded",
  2: "Delivered — awaiting client review.",
  3: "Client reviewed and requested changes",
  4: "Client approved — payment released",
  5: "Agreement cancelled",
};

export type StatusTone = "neutral" | "funded" | "review" | "revision" | "released" | "cancel";

export const AGREEMENT_STATUS_TONE: Record<AgreementStatus, StatusTone> = {
  0: "neutral",
  1: "funded",
  2: "review",
  3: "revision",
  4: "released",
  5: "cancel",
};

export function getStatusLabel(status: AgreementStatus): string {
  return AGREEMENT_STATUS_LABELS[status];
}

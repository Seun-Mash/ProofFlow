import type { Address, Hash } from "viem";

export const AGREEMENT_STATUS = {
  Created: 0,
  Funded: 1,
  Submitted: 2,
  RevisionRequested: 3,
  Completed: 4,
  Cancelled: 5,
} as const satisfies Record<string, number>;

export type AgreementStatusName = keyof typeof AGREEMENT_STATUS;
export type AgreementStatus = (typeof AGREEMENT_STATUS)[AgreementStatusName];

/** Mirrors the `Agreement` struct returned by `getAgreement`. Field names match the ABI exactly. */
export interface Agreement {
  id: bigint;
  projectTitle: string;
  freelancer: Address;
  client: Address;
  amount: bigint;
  deadline: bigint;
  deliveryURI: string;
  revisionURI: string;
  status: AgreementStatus;
  createdAt: bigint;
  fundedAt: bigint;
  submittedAt: bigint;
  completedAt: bigint;
}

export type AgreementRole = "freelancer" | "client" | "both";

export interface AgreementWithRole {
  agreement: Agreement;
  role: AgreementRole;
}

export type TimelineEventKind =
  | "created"
  | "funded"
  | "submitted"
  | "revisionRequested"
  | "resubmitted"
  | "completed"
  | "paymentDeferred"
  | "paymentWithdrawn"
  | "cancelled";

export interface TimelineEntry {
  kind: TimelineEventKind;
  label: string;
  timestamp: bigint;
  transactionHash?: Hash;
  /** True when this entry was reconstructed from a stored timestamp rather than an event log. */
  fromStoredState: boolean;
}

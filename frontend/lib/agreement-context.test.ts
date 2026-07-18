import { describe, expect, it } from "vitest";
import {
  canCancelUnfundedAgreement,
  getDeadlineContext,
  getEngagementTimestamp,
  shouldShowClientNudge,
} from "./agreement-context";
import { AGREEMENT_STATUS, type Agreement, type TimelineEntry } from "@/types/agreement";

const baseAgreement: Agreement = {
  id: 7n,
  projectTitle: "ProofFlow launch",
  freelancer: "0x9213960773664CE0C9916B2600a9d05638Ac9852",
  client: "0xB3F4B99E4dF9e9817Da67b33e75B49B2F01bf690",
  amount: 2_000_000_000_000_000_000n,
  deadline: 1_735_689_600n,
  deliveryURI: "ipfs://delivery",
  revisionURI: "",
  status: AGREEMENT_STATUS.Funded,
  createdAt: 1n,
  fundedAt: 2n,
  submittedAt: 0n,
  completedAt: 0n,
};

describe("agreement context", () => {
  it.each([
    AGREEMENT_STATUS.Created,
    AGREEMENT_STATUS.Funded,
    AGREEMENT_STATUS.Submitted,
    AGREEMENT_STATUS.RevisionRequested,
    AGREEMENT_STATUS.Completed,
    AGREEMENT_STATUS.Cancelled,
  ])("always labels deadline context as not enforced onchain for status %s", (status) => {
    const context = getDeadlineContext({ ...baseAgreement, status }, baseAgreement.deadline + 1n);
    expect(context.label).toMatch(/not enforced onchain/i);
  });

  it("describes overdue funded and submitted agreements without inventing automatic consequences", () => {
    const funded = getDeadlineContext(baseAgreement, baseAgreement.deadline + 1n);
    const submitted = getDeadlineContext(
      { ...baseAgreement, status: AGREEMENT_STATUS.Submitted },
      baseAgreement.deadline + 1n,
    );

    expect(funded.label).toMatch(/no work submitted yet/i);
    expect(submitted.label).toMatch(/awaiting client approval/i);
    expect(`${funded.label} ${submitted.label}`).not.toMatch(/refund|automatic|auto-release/i);
  });

  it("uses the completed timestamp stored in the agreement", () => {
    const agreement = { ...baseAgreement, status: AGREEMENT_STATUS.Completed, completedAt: 99n };
    expect(getEngagementTimestamp(agreement)).toBe(99n);
  });

  it("uses an existing revision event timestamp and never substitutes submittedAt", () => {
    const agreement = {
      ...baseAgreement,
      status: AGREEMENT_STATUS.RevisionRequested,
      submittedAt: 55n,
    };
    const timeline: TimelineEntry[] = [
      {
        kind: "revisionRequested",
        label: "Revision requested",
        timestamp: 77n,
        fromStoredState: false,
      },
    ];

    expect(getEngagementTimestamp(agreement, timeline)).toBe(77n);
    expect(getEngagementTimestamp(agreement)).toBeUndefined();
  });

  it("allows cancellation only for the freelancer on a Created, unfunded agreement", () => {
    const created = { ...baseAgreement, status: AGREEMENT_STATUS.Created, fundedAt: 0n };
    expect(canCancelUnfundedAgreement(created, "freelancer")).toBe(true);
    expect(canCancelUnfundedAgreement(created, "client")).toBe(false);
    expect(canCancelUnfundedAgreement({ ...created, fundedAt: 2n }, "freelancer")).toBe(false);
    expect(
      canCancelUnfundedAgreement({ ...created, status: AGREEMENT_STATUS.Funded }, "freelancer"),
    ).toBe(false);
  });

  it("shows the nudge helper only to the freelancer while work awaits review", () => {
    const submitted = { ...baseAgreement, status: AGREEMENT_STATUS.Submitted };
    expect(shouldShowClientNudge(submitted, "freelancer")).toBe(true);
    expect(shouldShowClientNudge(submitted, "client")).toBe(false);
    expect(shouldShowClientNudge(baseAgreement, "freelancer")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { AGREEMENT_STATUS_LABELS, AGREEMENT_STATUS_TONE, getStatusLabel } from "./status";
import { AGREEMENT_STATUS } from "@/types/agreement";

describe("status mapping", () => {
  it("defines exactly the six contract statuses, not seven", () => {
    expect(Object.keys(AGREEMENT_STATUS_LABELS)).toHaveLength(6);
    expect(Object.keys(AGREEMENT_STATUS_TONE)).toHaveLength(6);
  });

  it("has no separate payment-released state — Completed covers it", () => {
    expect(AGREEMENT_STATUS_LABELS[AGREEMENT_STATUS.Completed]).toMatch(/payment released/i);
  });

  it("maps every enum value to a human label", () => {
    for (const value of Object.values(AGREEMENT_STATUS)) {
      expect(getStatusLabel(value)).toBe(AGREEMENT_STATUS_LABELS[value]);
    }
  });

  it("assigns release and cancel semantics only to their matching states", () => {
    expect(AGREEMENT_STATUS_TONE[AGREEMENT_STATUS.Completed]).toBe("released");
    expect(AGREEMENT_STATUS_TONE[AGREEMENT_STATUS.Cancelled]).toBe("cancel");
    expect(Object.values(AGREEMENT_STATUS_TONE).filter((tone) => tone === "released")).toHaveLength(1);
    expect(Object.values(AGREEMENT_STATUS_TONE).filter((tone) => tone === "cancel")).toHaveLength(1);
  });
});

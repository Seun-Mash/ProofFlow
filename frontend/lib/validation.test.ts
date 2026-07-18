import { describe, expect, it } from "vitest";
import {
  validateProjectTitle,
  validateClientAddress,
  validateAmount,
  validateDeadline,
  validateDeliveryReference,
  validateRevisionReference,
} from "./validation";

const VALID_ADDRESS = "0x9213960773664CE0C9916B2600a9d05638Ac9852";
const OTHER_ADDRESS = "0xB3F4B99E4dF9e9817Da67b33e75B49B2F01bf690";

describe("validateProjectTitle", () => {
  it("rejects an empty title", () => {
    expect(validateProjectTitle("   ").valid).toBe(false);
  });

  it("rejects a title over 100 characters", () => {
    expect(validateProjectTitle("a".repeat(101)).valid).toBe(false);
  });

  it("accepts a normal title", () => {
    expect(validateProjectTitle("Landing page redesign").valid).toBe(true);
  });
});

describe("validateClientAddress", () => {
  it("rejects an empty address", () => {
    expect(validateClientAddress("").valid).toBe(false);
  });

  it("rejects a malformed address", () => {
    expect(validateClientAddress("not-an-address").valid).toBe(false);
  });

  it("rejects the client being the same as the freelancer", () => {
    const result = validateClientAddress(VALID_ADDRESS, VALID_ADDRESS);
    expect(result.valid).toBe(false);
  });

  it("is case-insensitive when comparing against the freelancer address", () => {
    const result = validateClientAddress(VALID_ADDRESS.toLowerCase(), VALID_ADDRESS.toUpperCase());
    expect(result.valid).toBe(false);
  });

  it("accepts a distinct, valid address", () => {
    expect(validateClientAddress(OTHER_ADDRESS, VALID_ADDRESS).valid).toBe(true);
  });
});

describe("validateAmount", () => {
  it("rejects an empty amount", () => {
    expect(validateAmount("").valid).toBe(false);
  });

  it("rejects a non-numeric amount", () => {
    expect(validateAmount("abc").valid).toBe(false);
  });

  it("rejects zero", () => {
    expect(validateAmount("0").valid).toBe(false);
  });

  it("rejects a negative-looking input", () => {
    expect(validateAmount("-1").valid).toBe(false);
  });

  it("rejects more than 18 decimal places", () => {
    expect(validateAmount(`1.${"1".repeat(19)}`).valid).toBe(false);
  });

  it("accepts a positive decimal amount", () => {
    expect(validateAmount("1.5").valid).toBe(true);
  });

  it("accepts a whole number amount", () => {
    expect(validateAmount("10").valid).toBe(true);
  });
});

describe("validateDeadline", () => {
  it("rejects an empty deadline", () => {
    expect(validateDeadline("").valid).toBe(false);
  });

  it("rejects an unparsable date", () => {
    expect(validateDeadline("not-a-date").valid).toBe(false);
  });

  it("rejects a date in the past", () => {
    expect(validateDeadline("2000-01-01").valid).toBe(false);
  });

  it("accepts a date in the future", () => {
    const future = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    expect(validateDeadline(future.toISOString().slice(0, 10)).valid).toBe(true);
  });
});

describe("validateDeliveryReference", () => {
  it("rejects an empty value", () => {
    expect(validateDeliveryReference("  ").valid).toBe(false);
  });

  it("rejects a value over 256 characters", () => {
    expect(validateDeliveryReference("a".repeat(257)).valid).toBe(false);
  });

  it("accepts a normal reference", () => {
    expect(validateDeliveryReference("ipfs://bafy.../deliverable.zip").valid).toBe(true);
  });
});

describe("validateRevisionReference", () => {
  it("rejects an empty value", () => {
    expect(validateRevisionReference("  ").valid).toBe(false);
  });

  it("rejects a value over 256 characters", () => {
    expect(validateRevisionReference("a".repeat(257)).valid).toBe(false);
  });

  it("accepts a normal reference", () => {
    expect(validateRevisionReference("Please adjust the header spacing").valid).toBe(true);
  });
});

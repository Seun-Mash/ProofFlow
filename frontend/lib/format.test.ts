import { describe, expect, it } from "vitest";
import { formatMon, parseMon, shortenHex, formatDeadline, formatTimestamp } from "./format";

describe("formatMon", () => {
  it("formats whole MON amounts without a trailing decimal", () => {
    expect(formatMon(1_000_000_000_000_000_000n)).toBe("1 MON");
  });

  it("trims trailing zeros from fractional amounts", () => {
    expect(formatMon(1_500_000_000_000_000_000n)).toBe("1.5 MON");
  });

  it("truncates to maxDecimals without rounding", () => {
    expect(formatMon(1_234_567_890_000_000_000n, 2)).toBe("1.23 MON");
  });

  it("formats zero as 0 MON", () => {
    expect(formatMon(0n)).toBe("0 MON");
  });
});

describe("parseMon", () => {
  it("round-trips a decimal string to wei", () => {
    expect(parseMon("1.5")).toBe(1_500_000_000_000_000_000n);
  });

  it("trims surrounding whitespace", () => {
    expect(parseMon("  2  ")).toBe(2_000_000_000_000_000_000n);
  });

  it("throws on a non-numeric input", () => {
    expect(() => parseMon("not-a-number")).toThrow();
  });
});

describe("shortenHex", () => {
  it("shortens a long hex value to a prefix…suffix form", () => {
    expect(shortenHex("0x9213960773664CE0C9916B2600a9d05638Ac9852")).toBe("0x9213…9852");
  });

  it("leaves short values untouched", () => {
    expect(shortenHex("0x1234")).toBe("0x1234");
  });

  it("respects a custom chars length", () => {
    expect(shortenHex("0x9213960773664CE0C9916B2600a9d05638Ac9852", 6)).toBe("0x921396…Ac9852");
  });
});

describe("formatDeadline", () => {
  it("formats a unix-seconds bigint as a short date", () => {
    const result = formatDeadline(1_735_689_600n);
    expect(result).toMatch(/\d{4}/);
  });
});

describe("formatTimestamp", () => {
  it("formats a unix-seconds bigint including a time component", () => {
    const result = formatTimestamp(1_735_689_600n);
    expect(result).toMatch(/\d{4}/);
    expect(result).toMatch(/\d{1,2}:\d{2}/);
  });
});

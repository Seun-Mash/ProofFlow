import { formatEther, parseEther } from "viem";

/** Formats a wei bigint as a MON amount string. Never touches the value with floating-point math. */
export function formatMon(amountWei: bigint, maxDecimals = 4): string {
  const full = formatEther(amountWei);
  const [whole, frac = ""] = full.split(".");
  const trimmedFrac = frac.slice(0, maxDecimals).replace(/0+$/, "");
  return trimmedFrac ? `${whole}.${trimmedFrac} MON` : `${whole} MON`;
}

/** Converts a user-typed MON amount into wei. Throws if the input isn't a valid decimal string. */
export function parseMon(amountInput: string): bigint {
  return parseEther(amountInput.trim() as `${number}`);
}

export function shortenHex(value: string, chars = 4): string {
  if (value.length <= 2 + chars * 2) return value;
  return `${value.slice(0, 2 + chars)}…${value.slice(-chars)}`;
}

/** The contract never reads the deadline after creation — always label it as informational. */
export function formatDeadline(deadlineSeconds: bigint): string {
  const date = new Date(Number(deadlineSeconds) * 1000);
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatTimestamp(seconds: bigint): string {
  const date = new Date(Number(seconds) * 1000);
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

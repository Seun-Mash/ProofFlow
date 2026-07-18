import type { Hash } from "viem";
import { deployment } from "@/lib/contract";
import { shortenHex } from "@/lib/format";

export function ExplorerLink({ hash }: { hash: Hash }) {
  const base = new URL(deployment.explorerUrl).origin;
  return (
    <a
      href={`${base}/tx/${hash}`}
      target="_blank"
      rel="noreferrer noopener"
      className="font-mono text-xs text-accent-green underline underline-offset-2"
    >
      {shortenHex(hash)}
    </a>
  );
}

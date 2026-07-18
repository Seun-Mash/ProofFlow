import type { Address } from "viem";
import { shortenHex } from "@/lib/format";
import { deployment } from "@/lib/contract";
import { CopyButton } from "@/components/ui/CopyButton";
import { ExternalLinkIcon } from "@/components/ui/Icons";

export function AddressPill({ address, showActions = false }: { address: Address; showActions?: boolean }) {
  const explorerBase = new URL(deployment.explorerUrl).origin;
  return (
    <span className="inline-flex max-w-full items-center gap-1">
      <span
        className="inline-flex items-center rounded-full border border-border bg-canvas-raised px-3 py-1 font-mono text-xs text-ink-muted"
        title={address}
      >
        {shortenHex(address)}
      </span>
      {showActions && (
        <>
          <CopyButton value={address} label="Copy address" />
          <a
            href={`${explorerBase}/address/${address}`}
            target="_blank"
            rel="noreferrer noopener"
            className="rounded-sm p-1.5 text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
            aria-label="View address on explorer"
          >
            <ExternalLinkIcon className="h-3.5 w-3.5" />
          </a>
        </>
      )}
    </span>
  );
}

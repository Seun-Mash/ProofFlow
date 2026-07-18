"use client";

import { useEffect, useRef } from "react";
import type { Connector } from "wagmi";
import { CloseIcon } from "@/components/ui/Icons";

interface WalletPickerProps {
  open: boolean;
  wallets: readonly Connector[];
  pendingId?: string;
  onSelect: (connector: Connector) => void;
  onClose: () => void;
}

export function WalletPicker({ open, wallets, pendingId, onSelect, onClose }: WalletPickerProps) {
  const firstWalletRef = useRef<HTMLButtonElement>(null);
  const busy = pendingId !== undefined;

  useEffect(() => {
    if (!open) return;
    firstWalletRef.current?.focus();
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onClose, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#0E1413]/65 p-5"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallet-picker-title"
        aria-describedby="wallet-picker-description"
        className="surface-shadow w-full max-w-md rounded-lg border border-border bg-canvas-raised p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow mb-3 text-accent">Connect</p>
            <h2 id="wallet-picker-title" className="font-display text-xl font-bold text-ink">
              Choose a wallet
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border text-ink-muted transition-[transform,border-color,color] duration-150 hover:scale-[.96] hover:border-accent hover:text-ink active:scale-[.92] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:scale-100"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <p id="wallet-picker-description" className="mt-3 text-sm leading-6 text-ink-muted">
          {wallets.length} wallets detected in this browser. Pick the one you want to connect with.
        </p>

        <ul className="mt-5 flex flex-col gap-2">
          {wallets.map((wallet, index) => {
            const isPending = pendingId === wallet.uid;
            return (
              <li key={wallet.uid}>
                <button
                  ref={index === 0 ? firstWalletRef : undefined}
                  type="button"
                  disabled={busy}
                  onClick={() => onSelect(wallet)}
                  aria-busy={isPending || undefined}
                  className="flex min-h-14 w-full items-center gap-3 rounded-sm border border-border bg-canvas px-4 py-3 text-left transition-[transform,border-color] duration-150 hover:scale-[.99] hover:border-accent active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:scale-100"
                >
                  <WalletIcon name={wallet.name} icon={wallet.icon} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                    {wallet.name}
                  </span>
                  {isPending && (
                    <span className="flex items-center gap-2 text-xs font-medium text-ink-muted">
                      <span
                        className="animate-spin h-3.5 w-3.5 rounded-full border-2 border-current border-r-transparent"
                        aria-hidden="true"
                      />
                      Waiting…
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-5 text-xs leading-5 text-ink-muted">
          Approve the connection in your wallet. ProofFlow never sees your seed phrase or private
          keys.
        </p>
      </div>
    </div>
  );
}

function WalletIcon({ name, icon }: { name: string; icon?: string }) {
  if (icon) {
    return (
      // EIP-6963 wallets supply their icon as an inline data URI. next/image
      // would add a loader round-trip for bytes we already hold, so this stays a
      // plain img.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={icon} alt="" aria-hidden="true" className="h-8 w-8 shrink-0 rounded-sm" />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="grid h-8 w-8 shrink-0 place-items-center rounded-sm border border-border bg-canvas-raised text-xs font-bold text-ink-muted"
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

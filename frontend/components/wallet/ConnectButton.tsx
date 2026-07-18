"use client";

import { useEffect, useMemo, useState } from "react";
import { useConnection, useConnect, useConnectors, useDisconnect, type Connector } from "wagmi";
import { AddressPill } from "./AddressPill";
import { WalletPicker } from "./WalletPicker";
import { CloseIcon } from "@/components/ui/Icons";
import { isUnverifiedFallback, resolveWalletConnectors } from "@/lib/wallets";

interface ConnectButtonProps {
  layout?: "header" | "menu";
  onAction?: () => void;
}

export function ConnectButton({ layout = "header", onAction }: ConnectButtonProps) {
  const { address, isConnected } = useConnection();
  const connectors = useConnectors();
  const { mutate: connect } = useConnect();
  const { mutate: disconnect } = useDisconnect();
  const isMenu = layout === "menu";

  const wallets = useMemo(() => resolveWalletConnectors(connectors), [connectors]);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pendingUid, setPendingUid] = useState<string | undefined>(undefined);

  // The generic fallback connector exists whether or not a wallet is installed,
  // so its presence proves nothing — only a `getProvider()` probe does.
  const needsProbe = isUnverifiedFallback(wallets);
  const [probedProvider, setProbedProvider] = useState<boolean | null>(null);

  useEffect(() => {
    if (!needsProbe) return;
    const fallback = wallets[0];
    if (!fallback) return;

    let cancelled = false;
    fallback
      .getProvider()
      .then((provider) => {
        if (!cancelled) setProbedProvider(Boolean(provider));
      })
      .catch(() => {
        if (!cancelled) setProbedProvider(false);
      });
    return () => {
      cancelled = true;
    };
  }, [needsProbe, wallets]);

  // Discovery is client-only, so the server render and first client render both
  // see the bare fallback with the probe unsettled (`null`). Assume a wallet is
  // present until proven otherwise — flashing "install a wallet" at someone who
  // has one is worse than a button that is briefly premature.
  const hasConnectableWallet = !needsProbe || probedProvider !== false;

  function disconnectWallet(): void {
    disconnect();
    onAction?.();
  }

  function connectWallet(connector: Connector): void {
    setPendingUid(connector.uid);
    connect(
      { connector },
      {
        onSuccess: () => {
          setPickerOpen(false);
          onAction?.();
        },
        onSettled: () => setPendingUid(undefined),
      },
    );
  }

  if (isConnected && address) {
    if (isMenu) {
      return (
        <div className="flex w-full flex-col gap-3">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-muted">Connected wallet</span>
            <AddressPill address={address} />
          </div>
          <button
            type="button"
            onClick={disconnectWallet}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-sm border border-accent-red px-4 py-2 text-sm font-semibold text-accent-red transition-[transform,background-color,color] duration-150 hover:scale-[.98] hover:bg-accent-red hover:text-accent-on active:scale-[.96]"
          >
            <CloseIcon className="h-4 w-4" />
            Disconnect
          </button>
        </div>
      );
    }

    return (
      <div className="flex min-w-0 items-center gap-2">
        <AddressPill address={address} />
        <button
          type="button"
          onClick={disconnectWallet}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-border px-3 text-xs font-semibold text-ink-muted transition-[transform,border-color,color] duration-150 hover:scale-[.96] hover:border-accent-red hover:text-accent-red active:scale-[.92]"
          aria-label="Disconnect wallet"
        >
          <CloseIcon className="h-3.5 w-3.5" />
          <span>Disconnect</span>
        </button>
      </div>
    );
  }

  // No wallet announced itself and the fallback has no provider behind it, so
  // there is nothing to connect to. A disabled button gives no way forward.
  if (wallets.length === 0 || !hasConnectableWallet) {
    return (
      <a
        href="https://ethereum.org/en/wallets/find-wallet/"
        target="_blank"
        rel="noreferrer noopener"
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-border px-4 py-2 text-sm font-semibold text-ink transition-[transform,border-color] duration-150 hover:scale-[.96] hover:border-accent active:scale-[.92] ${
          isMenu ? "w-full" : ""
        }`}
      >
        No wallet detected — install one
      </a>
    );
  }

  const isPending = pendingUid !== undefined;
  const soleWallet = wallets.length === 1 ? wallets[0] : undefined;
  // Naming the wallet is only useful when discovery actually identified one.
  // The server render and the pre-discovery client render see just the generic
  // fallback, whose name is the literal string "Injected" — jargon, and a promise
  // about which wallet will open that we cannot keep.
  const namedSoleWallet = soleWallet && !needsProbe ? soleWallet : undefined;

  return (
    <>
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          if (soleWallet) {
            connectWallet(soleWallet);
            return;
          }
          setPickerOpen(true);
        }}
        aria-haspopup={soleWallet ? undefined : "dialog"}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-on transition-transform duration-150 hover:scale-[.96] active:scale-[.92] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:scale-100 ${
          isMenu ? "w-full" : ""
        }`}
      >
        {isPending && (
          <span
            className="animate-spin h-3.5 w-3.5 rounded-full border-2 border-current border-r-transparent"
            aria-hidden="true"
          />
        )}
        {isPending
          ? "Connecting…"
          : namedSoleWallet
            ? `Connect ${namedSoleWallet.name}`
            : "Connect wallet"}
      </button>

      <WalletPicker
        open={pickerOpen}
        wallets={wallets}
        pendingId={pendingUid}
        onSelect={connectWallet}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}

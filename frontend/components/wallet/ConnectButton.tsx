"use client";

import { useConnection, useConnect, useConnectors, useDisconnect } from "wagmi";
import { AddressPill } from "./AddressPill";
import { CloseIcon } from "@/components/ui/Icons";

interface ConnectButtonProps {
  layout?: "header" | "menu";
  onAction?: () => void;
}

export function ConnectButton({ layout = "header", onAction }: ConnectButtonProps) {
  const { address, isConnected } = useConnection();
  const connectors = useConnectors();
  const { mutate: connect, isPending } = useConnect();
  const { mutate: disconnect } = useDisconnect();
  const isMenu = layout === "menu";

  function disconnectWallet(): void {
    disconnect();
    onAction?.();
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

  const primaryConnector = connectors[0];

  function connectWallet(): void {
    if (!primaryConnector) return;
    connect({ connector: primaryConnector });
    onAction?.();
  }

  return (
    <button
      type="button"
      disabled={!primaryConnector || isPending}
      onClick={connectWallet}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-accent-on transition-transform duration-150 hover:scale-[.96] active:scale-[.92] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:scale-100 ${
        isMenu ? "w-full" : ""
      }`}
    >
      {isPending && (
        <span className="animate-spin h-3.5 w-3.5 rounded-full border-2 border-current border-r-transparent" />
      )}
      {isPending ? "Connecting…" : "Connect wallet"}
    </button>
  );
}

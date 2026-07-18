import type { Connector } from "wagmi";

/** The id wagmi gives the generic `injected()` connector we register explicitly. */
export const GENERIC_INJECTED_ID = "injected";

/**
 * EIP-6963 discovery announces one connector per installed browser wallet, each
 * keyed by its RDNS (`io.metamask`, `app.phantom`, …) and carrying a display
 * name and icon. wagmi keeps those alongside the generic `injected()` connector
 * we register, which proxies whichever wallet last claimed `window.ethereum`.
 *
 * When discovery found anything, that generic entry is a duplicate of one of the
 * named ones and a worse one to show — no name, no icon, and no way for the user
 * to tell which wallet it will actually open. So it is dropped. It is kept only
 * as the sole fallback when discovery found nothing, which covers older wallets
 * that inject a provider without announcing themselves.
 */
export function resolveWalletConnectors(connectors: readonly Connector[]): Connector[] {
  const discovered = connectors.filter((connector) => connector.id !== GENERIC_INJECTED_ID);
  return discovered.length > 0 ? discovered : [...connectors];
}

/**
 * True when the only thing left is the generic fallback, meaning no wallet
 * announced itself. The connector still exists, so it cannot be used as
 * evidence a wallet is installed — that needs a `getProvider()` probe.
 */
export function isUnverifiedFallback(wallets: readonly Connector[]): boolean {
  return wallets.length === 1 && wallets[0]?.id === GENERIC_INJECTED_ID;
}

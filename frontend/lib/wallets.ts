import type { Connector } from "wagmi";

const GENERIC_INJECTED_ID = "injected";

/**
 * EIP-6963 discovery yields one named connector per installed wallet. wagmi
 * keeps our generic `injected()` alongside them, where it duplicates a named
 * entry with no name or icon to show. Drop it, unless it is all we have: older
 * wallets inject a provider without announcing themselves.
 */
export function resolveWalletConnectors(connectors: readonly Connector[]): Connector[] {
  const discovered = connectors.filter((connector) => connector.id !== GENERIC_INJECTED_ID);
  return discovered.length > 0 ? discovered : [...connectors];
}

/**
 * The generic connector exists even when no wallet is installed, so deciding
 * the empty state from it needs a `getProvider()` probe first.
 */
export function isUnverifiedFallback(wallets: readonly Connector[]): boolean {
  return wallets.length === 1 && wallets[0]?.id === GENERIC_INJECTED_ID;
}

"use client";

import { useMemo, type ReactNode } from "react";
import { createConfig, http, WagmiProvider } from "wagmi";
import { injected } from "wagmi/connectors";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMonadTestnetChain } from "@/lib/chain";
import { validateContractConfig } from "@/lib/contract";
import { ConfigErrorScreen } from "@/components/contract/ConfigErrorScreen";

const queryClient = new QueryClient();

/**
 * Builds the wagmi config. Exported so the SSR/stale-connector behaviour can be
 * asserted in isolation (see Web3Provider.test.ts).
 *
 * `ssr: true` is load-bearing here, not cosmetic. This provider is rendered on
 * the server first, then hydrated on the client. Without `ssr: true`, wagmi's
 * persist middleware rehydrates synchronously at config creation and writes the
 * *serialized* form of any previously connected connector — a plain
 * `{ id, name, type, uid }` object with no methods — straight into
 * `state.connections` with `state.current` pointing at it. If a write fires in
 * the window before `reconnect` swaps in a real connector instance,
 * `getConnectorClient` calls `connection.connector.getChainId()` on that plain
 * object and throws "connection.connector.getChainId is not a function".
 * `ssr: true` sets `skipHydration`, so stale state is only ever adopted through
 * `reconnect`, which rebuilds live connector instances.
 * See https://wagmi.sh/react/guides/ssr.
 */
export function buildWagmiConfig(rpcUrl: string) {
  const chain = createMonadTestnetChain(rpcUrl);

  return createConfig({
    chains: [chain],
    ssr: true,
    // EIP-6963: every installed wallet announces itself, so wagmi builds one
    // named connector per wallet with no configuration and no third-party
    // service. This defaults to true — set explicitly because the wallet picker
    // depends on it, and a silent default flip would quietly degrade the picker
    // to a single unnamed "Injected" entry.
    multiInjectedProviderDiscovery: true,
    // Fallback for wallets that inject a provider without announcing themselves.
    // When discovery finds anything, the picker drops this duplicate — see
    // `resolveWalletConnectors` in lib/wallets.ts.
    connectors: [injected()],
    transports: {
      [chain.id]: http(rpcUrl),
    },
  });
}

export function Web3Provider({ children }: { children: ReactNode }) {
  const rpcUrl = process.env.NEXT_PUBLIC_MONAD_RPC_URL;

  const validation = useMemo(() => validateContractConfig(rpcUrl), [rpcUrl]);

  const config = useMemo(() => {
    if (!validation.ok || !validation.config) return null;
    return buildWagmiConfig(validation.config.rpcUrl);
  }, [validation]);

  if (!validation.ok || !config) {
    return <ConfigErrorScreen errors={validation.errors} />;
  }

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}

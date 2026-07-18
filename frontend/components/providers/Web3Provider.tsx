"use client";

import { useMemo, type ReactNode } from "react";
import { createConfig, http, WagmiProvider } from "wagmi";
import { injected, walletConnect } from "wagmi/connectors";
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
export function buildWagmiConfig(rpcUrl: string, walletConnectProjectId?: string) {
  const chain = createMonadTestnetChain(rpcUrl);

  return createConfig({
    chains: [chain],
    ssr: true,
    connectors: [
      injected(),
      ...(walletConnectProjectId ? [walletConnect({ projectId: walletConnectProjectId })] : []),
    ],
    transports: {
      [chain.id]: http(rpcUrl),
    },
  });
}

export function Web3Provider({ children }: { children: ReactNode }) {
  const rpcUrl = process.env.NEXT_PUBLIC_MONAD_RPC_URL;
  const walletConnectProjectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;

  const validation = useMemo(() => validateContractConfig(rpcUrl), [rpcUrl]);

  const config = useMemo(() => {
    if (!validation.ok || !validation.config) return null;
    return buildWagmiConfig(validation.config.rpcUrl, walletConnectProjectId);
  }, [validation, walletConnectProjectId]);

  if (!validation.ok || !config) {
    return <ConfigErrorScreen errors={validation.errors} />;
  }

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiProvider>
  );
}

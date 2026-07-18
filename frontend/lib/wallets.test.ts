import { describe, expect, it } from "vitest";
import type { Connector } from "wagmi";
import { isUnverifiedFallback, resolveWalletConnectors } from "./wallets";

/** Only the fields the resolver reads; the rest of Connector is irrelevant here. */
function connector(id: string, name: string): Connector {
  return { id, name, uid: `uid-${id}` } as Connector;
}

const GENERIC = connector("injected", "Injected");
const METAMASK = connector("io.metamask", "MetaMask");
const RABBY = connector("io.rabby", "Rabby Wallet");

describe("resolveWalletConnectors", () => {
  it("drops the generic fallback when EIP-6963 discovery found named wallets", () => {
    const resolved = resolveWalletConnectors([GENERIC, METAMASK, RABBY]);

    expect(resolved.map((c) => c.id)).toEqual(["io.metamask", "io.rabby"]);
  });

  it("keeps the generic fallback when discovery found nothing, so older wallets still connect", () => {
    const resolved = resolveWalletConnectors([GENERIC]);

    expect(resolved.map((c) => c.id)).toEqual(["injected"]);
  });

  it("preserves announcement order so the picker is stable across renders", () => {
    const resolved = resolveWalletConnectors([GENERIC, RABBY, METAMASK]);

    expect(resolved.map((c) => c.name)).toEqual(["Rabby Wallet", "MetaMask"]);
  });

  it("returns an empty list unchanged rather than inventing a connector", () => {
    expect(resolveWalletConnectors([])).toEqual([]);
  });
});

describe("isUnverifiedFallback", () => {
  it("is true for the lone generic connector, which proves nothing about what is installed", () => {
    expect(isUnverifiedFallback([GENERIC])).toBe(true);
  });

  it("is false once a wallet has announced itself", () => {
    expect(isUnverifiedFallback([METAMASK])).toBe(false);
    expect(isUnverifiedFallback([METAMASK, RABBY])).toBe(false);
  });

  it("is false when there is nothing at all — that is a separate empty state", () => {
    expect(isUnverifiedFallback([])).toBe(false);
  });
});

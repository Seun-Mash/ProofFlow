"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { ConnectButton } from "@/components/wallet/ConnectButton";
import { WrongNetworkBanner } from "@/components/wallet/WrongNetworkBanner";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", description: "Your live agreements" },
  { href: "/create", label: "Create agreement", description: "Start a new milestone" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const menuOpen = openPathname === pathname;
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstMenuLinkRef = useRef<HTMLAnchorElement>(null);

  function closeMenu(returnFocus = false): void {
    setOpenPathname(null);
    if (returnFocus) menuButtonRef.current?.focus();
  }

  useEffect(() => {
    if (!menuOpen) return;
    firstMenuLinkRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closeMenu(true);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <div
      data-surface={isLanding ? "landing" : "app"}
      className="min-h-screen bg-canvas text-ink transition-colors duration-200"
    >
      {!isLanding && <WrongNetworkBanner />}
      <header
        className={`relative z-40 border-b border-border ${
          isLanding ? "absolute inset-x-0 top-0 bg-canvas/90" : "bg-canvas-raised/90"
        }`}
      >
        <div className="mx-auto grid h-18 max-w-7xl grid-cols-[1fr_auto] items-center px-5 sm:px-8 md:grid-cols-[1fr_auto_1fr]">
          <div className="min-w-0 justify-self-start">
            <Wordmark />
          </div>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} className={desktopNavClass(pathname, item.href)}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden min-w-0 justify-self-end md:block">
            <ConnectButton />
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpenPathname(menuOpen ? null : pathname)}
            className="relative grid h-11 w-11 place-items-center justify-self-end rounded-sm text-ink transition-colors hover:bg-canvas-raised md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            <span className="relative block h-5 w-5" aria-hidden="true">
              <span
                className={`absolute left-0 top-1 h-px w-5 bg-current transition-[transform,opacity] duration-200 ease-out ${
                  menuOpen ? "translate-y-1.5 rotate-45" : "translate-y-0 rotate-0"
                }`}
              />
              <span
                className={`absolute left-0 top-2.5 h-px w-5 bg-current transition-[transform,opacity] duration-200 ease-out ${
                  menuOpen ? "scale-x-0 opacity-0" : "scale-x-100 opacity-100"
                }`}
              />
              <span
                className={`absolute left-0 top-4 h-px w-5 bg-current transition-[transform,opacity] duration-200 ease-out ${
                  menuOpen ? "-translate-y-1.5 -rotate-45" : "translate-y-0 rotate-0"
                }`}
              />
            </span>
          </button>
        </div>

        <div
          id="mobile-navigation"
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          className={`absolute inset-x-0 top-full border-b border-border bg-canvas transition-[transform,opacity] duration-200 ease-out md:hidden ${
            menuOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0"
          }`}
        >
          <div className="mx-auto flex max-w-7xl flex-col px-5 py-4 sm:px-8">
            <nav className="flex flex-col" aria-label="Mobile navigation">
              {NAV_ITEMS.map((item, index) => (
                <Link
                  key={item.href}
                  ref={index === 0 ? firstMenuLinkRef : undefined}
                  href={item.href}
                  onClick={() => closeMenu()}
                  className={`flex min-h-16 flex-col justify-center border-b border-border py-3 ${mobileNavClass(
                    pathname,
                    item.href,
                  )}`}
                >
                  <span className="text-sm font-semibold">{item.label}</span>
                  <span className="mt-1 text-xs font-normal text-ink-muted">{item.description}</span>
                </Link>
              ))}
            </nav>

            <div className="py-4">
              <ConnectButton layout="menu" onAction={() => closeMenu()} />
            </div>
            <p className="border-t border-border pt-3 font-mono text-[10px] tracking-wide text-ink-faint">
              Reads agreements from Monad Testnet
            </p>
          </div>
        </div>
      </header>
      <main className={isLanding ? "" : "mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12"}>{children}</main>
    </div>
  );
}

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === href || pathname.startsWith("/agreements/");
  return pathname === href;
}

function desktopNavClass(pathname: string, href: string): string {
  const active = isActiveRoute(pathname, href);
  return `relative py-2 text-sm transition-colors ${
    active ? "font-semibold text-ink" : "font-medium text-ink-muted hover:text-ink"
  }`;
}

function mobileNavClass(pathname: string, href: string): string {
  return isActiveRoute(pathname, href) ? "text-ink" : "text-ink-muted hover:text-ink";
}

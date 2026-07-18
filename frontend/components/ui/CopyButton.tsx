"use client";

import { useState } from "react";
import { CopyIcon } from "@/components/ui/Icons";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs font-semibold text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent"
      aria-label={`${label}: ${value}`}
    >
      <CopyIcon className="h-3.5 w-3.5" />
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

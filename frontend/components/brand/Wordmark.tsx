import Link from "next/link";

export function Wordmark() {
  return (
    <Link href="/" className="font-display text-lg font-bold tracking-[-0.055em]" aria-label="ProofFlow home">
      <span className="text-ink">Proof</span>
      <span className="text-accent">Flow</span>
    </Link>
  );
}

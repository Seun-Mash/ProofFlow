import Link from "next/link";
import { Button } from "@/components/ui/Button";

export function DashboardEmptyState() {
  return (
    <div className="flex flex-col items-center gap-5 rounded-lg border border-dashed border-border bg-canvas-raised px-6 py-20 text-center">
      <span className="eyebrow text-accent">Your first proof trail</span>
      <h2 className="font-display text-2xl font-bold text-ink">No agreements yet</h2>
      <p className="max-w-md text-sm leading-6 text-ink-muted">
        Create a milestone agreement as a freelancer, or wait for a freelancer to send you one to fund as a client.
      </p>
      <Link href="/create">
        <Button>Create an agreement</Button>
      </Link>
    </div>
  );
}

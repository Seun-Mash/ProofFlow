import type { AgreementWithRole } from "@/types/agreement";
import { AgreementCard } from "@/components/agreement/AgreementCard";

interface AgreementGroupProps {
  title: string;
  items: AgreementWithRole[];
}

export function AgreementGroup({ title, items }: AgreementGroupProps) {
  if (items.length === 0) return null;

  const gridLayout =
    items.length === 1
      ? "max-w-md"
      : items.length === 2
        ? "max-w-4xl sm:grid-cols-2"
        : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between border-b border-border pb-3">
        <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
        <span className="data-value text-xs text-ink-muted">{items.length.toString().padStart(2, "0")}</span>
      </div>
      <div className={`grid w-full grid-cols-1 gap-4 ${gridLayout}`}>
        {items.map((item) => (
          <AgreementCard key={item.agreement.id.toString()} agreement={item.agreement} role={item.role} />
        ))}
      </div>
    </section>
  );
}

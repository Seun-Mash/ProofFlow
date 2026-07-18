import { CopyButton } from "@/components/ui/CopyButton";
import { ExternalLinkIcon } from "@/components/ui/Icons";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Delivery/revision references are free-text on-chain — only linkify when it is actually a URL. */
export function DeliveryLink({
  value,
  label,
  copyLabel = "Copy reference",
}: {
  value: string;
  label: string;
  copyLabel?: string;
}) {
  if (!value) return null;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {isHttpUrl(value) ? (
        <a
          href={value}
          target="_blank"
          rel="noreferrer noopener"
          className="data-value inline-flex min-w-0 items-start gap-2 break-all text-sm leading-6 text-accent underline decoration-accent/35 underline-offset-4"
          aria-label={label}
        >
          <span>{value}</span>
          <ExternalLinkIcon className="mt-1 h-4 w-4 shrink-0" />
        </a>
      ) : (
        <p className="data-value break-all text-sm leading-6 text-ink">{value}</p>
      )}
      <div>
        <CopyButton value={value} label={copyLabel} />
      </div>
    </div>
  );
}

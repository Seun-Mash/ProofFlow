"use client";

import { useEffect, useState } from "react";
import type { Agreement } from "@/types/agreement";
import { Card } from "@/components/ui/Card";
import { CopyButton } from "@/components/ui/CopyButton";
import { buttonClasses } from "@/components/ui/Button";

export function buildNudgeMessage(agreement: Agreement, agreementUrl: string): string {
  return `Hi — the milestone '${agreement.projectTitle}' is delivered and awaiting your review on ProofFlow: ${agreementUrl}. Delivery: ${agreement.deliveryURI}.`;
}

export function ClientNudgeCard({ agreement }: { agreement: Agreement }) {
  const relativeUrl = `/agreements/${agreement.id.toString()}`;
  const [agreementUrl, setAgreementUrl] = useState(relativeUrl);
  const [message, setMessage] = useState(() => buildNudgeMessage(agreement, relativeUrl));

  useEffect(() => {
    const update = window.setTimeout(() => {
      const absoluteUrl = new URL(relativeUrl, window.location.origin).toString();
      setAgreementUrl(absoluteUrl);
      setMessage(buildNudgeMessage(agreement, absoluteUrl));
    }, 0);
    return () => window.clearTimeout(update);
  }, [agreement, relativeUrl]);

  const whatsAppUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const emailUrl = `mailto:?subject=${encodeURIComponent(`ProofFlow review: ${agreement.projectTitle}`)}&body=${encodeURIComponent(
    message,
  )}`;

  return (
    <Card className="border-accent/35 bg-accent-soft/35">
      <p className="eyebrow text-accent">Nudge your client</p>
      <h2 className="mt-3 font-display text-xl font-bold text-ink">Share a ready-to-send review reminder</h2>
      <p id="nudge-helper-note" className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
        ProofFlow does not message the client. Edit this note, then send it yourself through your preferred channel.
      </p>

      <label htmlFor="client-nudge-message" className="mt-5 block text-xs font-semibold text-ink-muted">
        Message
      </label>
      <textarea
        id="client-nudge-message"
        aria-describedby="nudge-helper-note"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        rows={5}
        className="mt-2 w-full resize-y rounded-sm border border-border bg-canvas-raised px-3 py-3 text-sm leading-6 text-ink outline-none transition-colors focus:border-accent"
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <CopyButton value={message} label="Copy message" />
        <CopyButton value={agreementUrl} label="Copy link" />
        <a href={whatsAppUrl} target="_blank" rel="noreferrer noopener" className={buttonClasses("secondary")}>
          Open WhatsApp
        </a>
        <a href={emailUrl} className={buttonClasses("secondary")}>
          Open email
        </a>
      </div>
      <p className="mt-3 text-xs leading-5 text-ink-faint">
        These actions only copy text or open another app. ProofFlow sends nothing on your behalf.
      </p>
    </Card>
  );
}

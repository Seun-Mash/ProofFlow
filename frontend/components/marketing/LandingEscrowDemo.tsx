"use client";

import { useEffect, useState } from "react";
import { EscrowStateBar } from "@/components/agreement/EscrowStateBar";
import { AGREEMENT_STATUS, type AgreementStatus } from "@/types/agreement";

export function LandingEscrowDemo() {
  const [status, setStatus] = useState<AgreementStatus>(AGREEMENT_STATUS.Funded);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setStatus(AGREEMENT_STATUS.Completed), reduced ? 0 : 1500);
    return () => window.clearTimeout(timer);
  }, []);

  return <EscrowStateBar status={status} animated />;
}

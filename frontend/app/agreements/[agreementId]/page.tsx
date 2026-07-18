import { AgreementDetails } from "@/components/agreement/AgreementDetails";

interface AgreementPageProps {
  params: Promise<{ agreementId: string }>;
}

export default async function AgreementPage({ params }: AgreementPageProps) {
  const { agreementId } = await params;

  if (!/^\d+$/.test(agreementId)) {
    return <p className="text-sm text-accent-red">&quot;{agreementId}&quot; isn&apos;t a valid agreement id.</p>;
  }

  return <AgreementDetails agreementId={BigInt(agreementId)} />;
}

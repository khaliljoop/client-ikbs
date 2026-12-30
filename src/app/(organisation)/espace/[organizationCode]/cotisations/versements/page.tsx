import OperationalPaymentWorkspace from "../apercu-versement/operational-payment-workspace";

export default async function PaymentsPage({ params, searchParams }: {
  params: Promise<{ organizationCode: string }>;
  searchParams: Promise<{ membre?: string | string[] }>;
}) {
  const [{ organizationCode }, { membre }] = await Promise.all([params, searchParams]);
  const memberId = typeof membre === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(membre) ? membre : undefined;
  return <OperationalPaymentWorkspace code={organizationCode} initialMember={memberId} />;
}

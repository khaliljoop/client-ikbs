import PaymentMethodsWorkspace from "@/features/payment-methods/PaymentMethodsWorkspace";

export default async function PaymentMethodsPage({ params }: { params: Promise<{ organizationCode: string }> }) {
  const { organizationCode } = await params;
  return <PaymentMethodsWorkspace code={organizationCode} />;
}

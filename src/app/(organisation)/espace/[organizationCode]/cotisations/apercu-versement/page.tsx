import RecipePaymentWorkspace from "./recipe-payment-workspace";
import OperationalPaymentWorkspace from "./operational-payment-workspace";

export default async function PaymentPage({ params }: { params: Promise<{ organizationCode: string }> }) {
  const { organizationCode } = await params;
  return process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_IKBS_UNIFIED_RECIPE === "1"
    ? <RecipePaymentWorkspace code={organizationCode} /> : <OperationalPaymentWorkspace code={organizationCode} />;
}

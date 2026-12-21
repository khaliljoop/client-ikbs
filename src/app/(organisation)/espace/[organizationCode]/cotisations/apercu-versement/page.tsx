import { notFound } from "next/navigation";
import RecipePaymentWorkspace from "./recipe-payment-workspace";

export default async function RecipePaymentPage({ params }: { params: Promise<{ organizationCode: string }> }) {
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_PUBLIC_IKBS_UNIFIED_RECIPE !== "1") notFound();
  return <RecipePaymentWorkspace code={(await params).organizationCode} />;
}

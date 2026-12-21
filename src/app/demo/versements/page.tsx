import { notFound } from "next/navigation";
import PaymentPreviewDemo from "./payment-preview-demo";

export default function PaymentPreviewDemoPage() {
  if (process.env.NODE_ENV !== "development" || process.env.IKBS_PAYMENT_PREVIEW_DEMO !== "1") notFound();
  return <PaymentPreviewDemo />;
}

// Author: @mabae / ahura
import PaymentResultClient from "./payment-result-client";

type PaymentResultProps = {
  searchParams: Promise<{ status?: string; orderId?: string }>;
};

export const dynamic = "force-dynamic";
export const metadata = {
  title: "پیگیری پرداخت",
  robots: { index: false, follow: false },
};

export default async function PaymentResultPage({ searchParams }: PaymentResultProps) {
  const params = await searchParams;
  const canceled = params.status === "not-completed";
  const orderId = typeof params.orderId === "string" && /^[0-9a-f-]{36}$/i.test(params.orderId)
    ? params.orderId
    : "";

  return <PaymentResultClient canceled={canceled} orderId={orderId} />;
}

// Author: @mabae / ahura
import DemoOrderConfirmation from "./order-confirmation";

type OrderConfirmationPageProps = { params: Promise<{ id: string }> };

export const metadata = {
  title: "رسید ثبت سفارش",
  robots: { index: false, follow: false },
};

export default async function OrderConfirmationPage({ params }: OrderConfirmationPageProps) {
  const { id } = await params;
  return <DemoOrderConfirmation orderId={id} />;
}

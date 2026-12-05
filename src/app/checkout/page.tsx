// Author: @mabae / ahura
import { demoProducts } from "@shiftery/contracts";
import DemoCheckout from "./demo-checkout";
import ShoppingFlowHeader from "../shopping/flow-header";

export const metadata = {
  title: "تسویه‌حساب و ثبت سفارش",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <main className="shopping-page">
      <ShoppingFlowHeader step="review" />
      <DemoCheckout products={demoProducts} />
    </main>
  );
}

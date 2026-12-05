// Author: @mabae / ahura
import { demoProducts } from "@shiftery/contracts";
import CartExperience from "./cart-experience";
import ShoppingFlowHeader from "../shopping/flow-header";

export const metadata = {
  title: "سبد خرید",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <main className="shopping-page">
      <ShoppingFlowHeader step="cart" />
      <CartExperience products={demoProducts} />
    </main>
  );
}

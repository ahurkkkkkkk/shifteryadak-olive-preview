// Author: @mabae / ahura
import AccountExperience from "./account-experience";
import ShoppingFlowHeader from "../shopping/flow-header";

export const metadata = {
  title: "حساب کاربری",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <main className="shopping-page">
      <ShoppingFlowHeader />
      <div className="shopping-page-heading">
        <div>
          <h1>حساب کاربری</h1>
        </div>
      </div>
      <AccountExperience />
    </main>
  );
}

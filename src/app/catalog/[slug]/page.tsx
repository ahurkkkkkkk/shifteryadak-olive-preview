// Author: @mabae / ahura
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct } from "@/lib/catalog";
import AddToCartButton from "../../cart/add-to-cart-button";
import CartLink from "../../cart/cart-link";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
};

export async function generateMetadata({ params, searchParams }: ProductPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const product = await getProduct(slug, query.q);
  return {
    title: product ? `${product.name} | شیفتر یدک` : "محصول پیدا نشد",
    description: product?.description ?? "فروشگاه اینترنتی لوازم یدکی موتورسیکلت شیفتر یدک.",
    robots: { index: false, follow: false },
  };
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { slug } = await params;
  const queryParams = await searchParams;
  const product = await getProduct(slug, queryParams.q);
  if (!product) notFound();

  return (
    <main className="demo-page" dir="rtl">
      <header>
        <div>
          <span className={"badge" + (product.stockStatus === "out_of_stock" ? " out" : "")}>
            {product.stockStatus === "out_of_stock" ? "ناموجود" : "موجود در انبار"}
          </span>
          <h1>{product.name}</h1>
          <p>
            برند {product.brand} · کد کالا: <span dir="ltr">{product.sku}</span>
          </p>
        </div>
        <div className="storefront-actions">
          <CartLink />
          <Link href="/catalog">بازگشت به کاتالوگ</Link>
        </div>
      </header>
      <section className="product-card">
        <h2>مشخصات و توضیحات کالا</h2>
        <p>{product.description}</p>
        <p>
          <strong>قیمت:</strong> {new Intl.NumberFormat("fa-IR").format(product.priceToman)} تومان
        </p>
        <AddToCartButton
          productId={product.id}
          maxQuantity={product.quantity}
          disabled={product.stockStatus !== "in_stock"}
        />
      </section>
    </main>
  );
}

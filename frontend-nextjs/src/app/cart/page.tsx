"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { cartApi } from "@/lib/store/cart-api";
import { getMediaUrl } from "@/lib/store/media";
import type { CartItem } from "@/types/store/cart";
import CartRecommendations from "@/components/store/product/CartRecommendations";

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyItem, setBusyItem] = useState<number | null>(null);
  const [error, setError] = useState("");

  const formatPrice = (value: number | string) =>
    `₹${Number(value).toLocaleString("en-IN")}`;

  const loadCart = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await cartApi.get();

      setItems(response.data || []);
      setSubtotal(Number(response.subtotal || 0));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your shopping bag."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  async function updateQuantity(item: CartItem, change: number) {
    const currentQuantity = Number(item.quantity);
    const newQuantity = currentQuantity + change;

    if (newQuantity < 1) return;

    const stock = Number(item.product?.available_stock ?? 0);

    if (newQuantity > stock) {
      setError(`Only ${stock} pieces are currently available.`);
      return;
    }

    try {
      setBusyItem(Number(item.id));
      setError("");

      const response = await cartApi.update(
        Number(item.id),
        newQuantity
      );

      setItems(response.data || []);
      setSubtotal(Number(response.subtotal || 0));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update quantity."
      );
    } finally {
      setBusyItem(null);
    }
  }

  async function removeItem(itemId: number) {
    try {
      setBusyItem(itemId);
      setError("");

      const response = await cartApi.remove(itemId);

      setItems(response.data || []);
      setSubtotal(Number(response.subtotal || 0));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove this product."
      );
    } finally {
      setBusyItem(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] text-[#211a14]">
      <Header variant="inner" />



      <nav
        aria-label="Breadcrumb"
        className="mb-8 text-[10px] tracking-[0.15em] text-[#928477]"
      >
        <Link href="/" className="hover:text-[#a17c43]">
            HOME
        </Link>

        <span className="mx-3">/</span>

        <span className="text-[#a17c43]">
            SHOPPING BAG
        </span>
      </nav>

      <section className="mx-auto max-w-[1200px] px-5 pb-20 pt-36 sm:px-8 lg:px-12">
        {/* Page Heading */}
        <div className="mb-12 text-center">
          <p className="text-[10px] tracking-[0.35em] text-[#a17c43]">
            ELARVYN · FINE JEWELLERY HOUSE
          </p>

          <h1 className="mt-4 font-serif text-4xl sm:text-5xl">
            Your Shopping Bag
          </h1>

          <p className="mt-4 text-sm text-[#82786d]">
            Thoughtfully selected pieces, waiting to be yours.
          </p>
        </div>

        {loading ? (
          <div className="py-24 text-center">
            <p className="font-serif text-xl text-[#a17c43]">
              Preparing your shopping bag...
            </p>
          </div>
        ) : items.length === 0 ? (
          /* Empty Cart */
          <div className="border border-[#e5ded2] bg-white px-6 py-20 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#dfd2bd] font-serif text-4xl text-[#b18b57]">
              ♡
            </div>

            <h2 className="mt-7 font-serif text-3xl">
              Your bag is waiting
            </h2>

            <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#70665b]">
              Discover timeless jewellery and add the pieces
              that speak to you.
            </p>

            <Link
              href="/products"
              className="mt-8 inline-block bg-[#211a14] px-9 py-4 text-[10px] tracking-[0.2em] text-white transition hover:bg-[#a17c43]"
            >
              EXPLORE JEWELLERY
            </Link>
          </div>
        ) : (
          /* Cart Products */
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_350px]">
            <div>
              <div className="mb-6 flex items-center justify-between border-b border-[#ded5c8] pb-4">
                <h2 className="text-[11px] tracking-[0.2em]">
                  YOUR SELECTION
                </h2>

                <span className="text-xs text-[#82786d]">
                  {items.length} products
                </span>
              </div>

              <div className="space-y-7">
                {items.map((item) => {
                  const image = getMediaUrl(item.product?.image);
                  const itemPrice = Number(item.unit_price);
                  const quantity = Number(item.quantity);

                  return (
                    <article
                      key={item.id}
                      className="flex flex-col gap-5 border-b border-[#ded5c8] pb-7 sm:flex-row"
                    >
                      {/* Product Image */}
                      <div className="h-40 w-full shrink-0 overflow-hidden bg-[#eee8de] sm:w-32">
                        {image ? (
                          <img
                            src={image}
                            alt={item.product?.name || "Jewellery"}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center font-serif text-5xl text-[#a17c43]">
                            E
                          </div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="flex flex-1 flex-col justify-between gap-4">
                        <div>
                          <h3 className="font-serif text-xl">
                            {item.product?.name || "Product unavailable"}
                          </h3>

                          {item.product?.sku && (
                            <p className="mt-2 text-[10px] tracking-wider text-[#928477]">
                              SKU: {item.product.sku}
                            </p>
                          )}

                          <p className="mt-3 text-sm text-[#71675c]">
                            {formatPrice(itemPrice)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4">
                          {/* Quantity */}
                          <div className="flex h-10 items-center border border-[#d8cdbd]">
                            <button
                              type="button"
                              disabled={
                                quantity <= 1 ||
                                busyItem === Number(item.id)
                              }
                              onClick={() => updateQuantity(item, -1)}
                              className="h-full w-10 disabled:opacity-30"
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>

                            <span className="w-8 text-center text-sm">
                              {quantity}
                            </span>

                            <button
                              type="button"
                              disabled={
                                quantity >= Number(
                                  item.product?.available_stock ?? 0
                                ) ||
                                busyItem === Number(item.id)
                              }
                              onClick={() => updateQuantity(item, 1)}
                              className="h-full w-10 disabled:opacity-30"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          {/* Remove */}
                          <button
                            type="button"
                            disabled={busyItem === Number(item.id)}
                            onClick={() => removeItem(Number(item.id))}
                            className="text-[10px] tracking-[0.15em] text-[#9b7460] underline underline-offset-4 hover:text-red-700 disabled:opacity-40"
                          >
                            {busyItem === Number(item.id)
                              ? "PLEASE WAIT..."
                              : "REMOVE"}
                          </button>
                        </div>
                      </div>

                      {/* Line Total */}
                      <div className="text-right sm:min-w-28">
                        <p className="font-serif text-lg">
                          {formatPrice(Number(item.line_total))}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              <Link
                href="/products"
                className="mt-8 inline-block text-[10px] tracking-[0.2em] text-[#a17c43] hover:underline"
              >
                ← CONTINUE SHOPPING
              </Link>
            </div>

            {/* Order Summary */}
            <aside className="h-fit border border-[#ded5c8] bg-white p-7">
              <h2 className="font-serif text-2xl">
                Order Summary
              </h2>

              <div className="mt-7 flex justify-between border-b border-[#e8e0d5] pb-5 text-sm">
                <span className="text-[#82786d]">
                  Products
                </span>

                <span>{items.length}</span>
              </div>

              <div className="mt-5 flex justify-between text-sm">
                <span className="text-[#82786d]">
                  Subtotal
                </span>

                <span className="font-medium">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <div className="mt-5 flex justify-between text-sm">
                <span className="text-[#82786d]">
                  Shipping
                </span>

                <span className="text-[#a17c43]">
                  Calculated at checkout
                </span>
              </div>

              <div className="mt-7 flex justify-between border-t border-[#ded5c8] pt-6">
                <span className="font-serif text-xl">
                  Total
                </span>

                <span className="font-serif text-xl">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <button
                type="button"
                disabled
                className="mt-8 w-full cursor-not-allowed bg-[#211a14] px-5 py-5 text-[10px] tracking-[0.2em] text-white opacity-60"
                title="Checkout integration is the next development step"
              >
                CHECKOUT — COMING NEXT
              </button>

              <p className="mt-5 text-center text-[10px] leading-6 text-[#928477]">
                Secure checkout and payment options will be
                available in the next phase.
              </p>
            </aside>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-6 border border-red-700/30 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </p>
        )}

        <CartRecommendations
            excludeProductIds={items.map((item) => Number(item.product_id))}
        />
      </section>
    </main>
  );
}

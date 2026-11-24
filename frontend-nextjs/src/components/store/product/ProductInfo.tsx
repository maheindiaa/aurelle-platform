"use client";

import { useState } from "react";
import type { Product } from "@/types/store/product";
import { cartApi } from "@/lib/store/cart-api";

type Props = {
  product: Product;
};

export default function ProductInfo({ product }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");
  const [cartCount, setCartCount] = useState<number | null>(null);

  const price = Number(product.price);
  const mrp = Number(product.compare_at_price || 0);

  const discount =
    mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const stock = Number(product.stock);
  const inStock = stock > 0;

  const formatPrice = (value: number) =>
    `\u20B9${value.toLocaleString("en-IN")}`;

  async function handleAddToCart() {
    if (!inStock || adding) return;

    setAdding(true);
    setCartMessage("");
    setCartError("");

    try {
      const result = await cartApi.add(Number(product.id), quantity);

      setCartCount(result.total_items ?? null);
      setCartMessage(
        `${product.name} successfully added to your cart.`
      );
    } catch (error) {
      setCartError(
        error instanceof Error
          ? error.message
          : "Unable to add product to cart. Please try again."
      );
    } finally {
      setAdding(false);
    }
  }

  return (
    <section className="flex flex-col text-[#211a14]">
      <p className="text-[10px] tracking-[0.3em] text-[#a17c43]">
        ELARVYN · FINE JEWELLERY HOUSE
      </p>

      <p className="mt-8 text-[10px] uppercase tracking-[0.25em] text-[#928477]">
        {product.category || "Fine Jewellery"}
      </p>

      <h1 className="mt-3 font-serif text-4xl font-normal leading-tight sm:text-5xl">
        {product.name}
      </h1>

      {product.sku && (
        <p className="mt-4 text-[10px] tracking-wider text-[#928477]">
          PRODUCT CODE: {product.sku}
        </p>
      )}

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <span className="font-serif text-3xl">
          {formatPrice(price)}
        </span>

        {discount > 0 && (
          <>
            <span className="text-sm text-[#a69b8d] line-through">
              {formatPrice(mrp)}
            </span>

            <span className="border border-[#a17c43]/40 px-2 py-1 text-[10px] text-[#a17c43]">
              {discount}% OFF
            </span>
          </>
        )}
      </div>

      <p
        className={`mt-4 text-xs ${
          inStock ? "text-green-700" : "text-red-700"
        }`}
      >
        {inStock
          ? `${stock} pieces available`
          : "Currently unavailable"}
      </p>

      <div className="my-7 h-px bg-[#ded5c8]" />

      <h2 className="text-[10px] tracking-[0.25em] text-[#a17c43]">
        THE STORY
      </h2>

      <p className="mt-3 text-sm leading-8 text-[#71675c]">
        {product.description ||
          "A timeless expression of fine jewellery."}
      </p>

      <div className="mt-7 space-y-4 border-y border-[#ded5c8] py-6 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-[#928477]">Material</span>
          <span className="text-right">
            {product.material || "Not specified"}
          </span>
        </div>

        <div className="flex justify-between gap-4">
          <span className="text-[#928477]">Category</span>
          <span>{product.category || "Fine Jewellery"}</span>
        </div>

        <div className="flex justify-between gap-4">
          <span className="text-[#928477]">Gender</span>
          <span>
            {product.gender?.replaceAll("_", " ") || "Unspecified"}
          </span>
        </div>
      </div>

      {/* Quantity */}
      <div className="mt-7">
        <p className="mb-3 text-[10px] tracking-[0.2em] text-[#928477]">
          QUANTITY
        </p>

        <div className="flex h-12 w-32 items-center justify-between border border-[#d8cdbd]">
          <button
            type="button"
            disabled={quantity <= 1}
            onClick={() =>
              setQuantity((q) => Math.max(1, q - 1))
            }
            className="h-full flex-1 disabled:opacity-30"
            aria-label="Decrease quantity"
          >
            −
          </button>

          <span>{quantity}</span>

          <button
            type="button"
            disabled={quantity >= stock}
            onClick={() =>
              setQuantity((q) => Math.min(stock, q + 1))
            }
            className="h-full flex-1 disabled:opacity-30"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>

      {/* Add to Cart */}
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={!inStock || adding}
        className="mt-8 flex min-h-14 w-full items-center justify-center bg-[#211a14] px-6 text-[10px] tracking-[0.25em] text-[#f8f5ef] transition hover:bg-[#a17c43] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {adding
          ? "ADDING TO CART..."
          : inStock
            ? "ADD TO CART"
            : "OUT OF STOCK"}
      </button>

      {/* API Feedback */}
      {cartMessage && (
        <div
          role="status"
          className="mt-4 border border-green-700/30 bg-green-50 p-4 text-sm text-green-800"
        >
          <p>{cartMessage}</p>

          {cartCount !== null && (
            <p className="mt-1 text-xs">
              Total cart items: {cartCount}
            </p>
          )}
        </div>
      )}

      {cartError && (
        <p
          role="alert"
          className="mt-4 border border-red-700/30 bg-red-50 p-4 text-sm text-red-800"
        >
          {cartError}
        </p>
      )}

      <p className="mt-6 text-xs leading-6 text-[#82786d]">
        Each ELARVYN creation is selected with care and crafted
        to celebrate timeless elegance.
      </p>
    </section>
  );
}

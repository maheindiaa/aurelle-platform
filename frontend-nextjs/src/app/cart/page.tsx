"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { cartApi } from "@/lib/store/cart-api";
import { getMediaUrl } from "@/lib/store/media";
import type { CartItem } from "@/types/store/cart";
import CartRecommendations from "@/components/store/product/CartRecommendations";

type AppliedCoupon = {
  code: string;
  discount_amount: number;
};

type AvailableCoupon = {
  id: number;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number | string;
  minimum_order_amount: number | string;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyItem, setBusyItem] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Coupon states
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] =
    useState<AppliedCoupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");

  const [availableCoupons, setAvailableCoupons] =
    useState<AvailableCoupon[]>([]);

  const [couponsLoading, setCouponsLoading] =
    useState(true);

  const formatPrice = (value: number | string) =>
    `₹${Number(value).toLocaleString("en-IN")}`;

  const isAvailable = (item: CartItem) =>
    Number(item.product?.available_stock ?? 0) >=
    Number(item.quantity);

  const syncCart = (cartItems: CartItem[]) => {
    setItems(cartItems);

    setSelectedIds((previous) => {
      const validIds = cartItems
        .filter(isAvailable)
        .map((item) => String(item.id));

      if (previous.length === 0) {
        return validIds;
      }

      return previous.filter((id) =>
        validIds.includes(id)
      );
    });
  };

  const loadCart = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await cartApi.get();
      const cartItems = response.data || [];

      setItems(cartItems);

      setSelectedIds(
        cartItems
          .filter(isAvailable)
          .map((item) => String(item.id))
      );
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

  // Fetch active customer coupons from the public Store API.
  useEffect(() => {
    let active = true;

    async function loadAvailableCoupons() {
      try {
        setCouponsLoading(true);

        const response = await fetch(
          `${API_BASE_URL}/api/coupons/available`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
          throw new Error("Unable to load available offers.");
        }

        if (active) {
          setAvailableCoupons(
            Array.isArray(result.data?.coupons)
              ? result.data.coupons
              : []
          );
        }
      } catch {
        if (active) setAvailableCoupons([]);
      } finally {
        if (active) setCouponsLoading(false);
      }
    }

    loadAvailableCoupons();

    return () => {
      active = false;
    };
  }, []);

  // Auto-apply coupon selected from the Offers page.
  useEffect(() => {
    if (loading || items.length === 0) return;

    const pendingCode = localStorage.getItem(
      "elarvyn_pending_coupon"
    );

    if (!pendingCode) return;

    localStorage.removeItem(
      "elarvyn_pending_coupon"
    );

    setCouponCode(pendingCode);
    applyCoupon(pendingCode);
  }, [loading, items.length]);

  const selectedItems = items.filter((item) =>
    selectedIds.includes(String(item.id))
  );

  const selectedSubtotal = selectedItems.reduce(
    (total, item) =>
      total +
      Number(item.unit_price) *
        Number(item.quantity),
    0
  );

  const eligibleCoupons = availableCoupons.filter(
    (coupon) =>
      selectedSubtotal >=
      Number(coupon.minimum_order_amount || 0)
  );

  const couponDiscount = appliedCoupon
    ? Math.min(
        Number(appliedCoupon.discount_amount),
        selectedSubtotal
      )
    : 0;

  const finalTotal = Math.max(
    0,
    selectedSubtotal - couponDiscount
  );

  const allAvailableSelected =
    items.filter(isAvailable).length > 0 &&
    items
      .filter(isAvailable)
      .every((item) =>
        selectedIds.includes(String(item.id))
      );

  function toggleItemSelection(item: CartItem) {
    if (!isAvailable(item)) {
      setError("This product is currently out of stock.");
      return;
    }

    const itemId = String(item.id);

    setError("");
    setCouponMessage("");

    // Coupon is based on the full cart.
    // Reapply it if selection changes.
    if (appliedCoupon) {
      setAppliedCoupon(null);
      setCouponMessage(
        "Product selection changed. Please reapply your coupon."
      );
    }

    setSelectedIds((previous) =>
      previous.includes(itemId)
        ? previous.filter((id) => id !== itemId)
        : [...previous, itemId]
    );
  }

  function toggleSelectAll() {
    const availableItems = items.filter(isAvailable);
    const availableIds = availableItems.map((item) =>
      String(item.id)
    );

    const allSelected = availableIds.every((id) =>
      selectedIds.includes(id)
    );

    setSelectedIds(
      allSelected ? [] : availableIds
    );

    if (appliedCoupon) {
      setAppliedCoupon(null);
      setCouponMessage(
        "Product selection changed. Please reapply your coupon."
      );
    }
  }

  async function updateQuantity(
    item: CartItem,
    change: number
  ) {
    const currentQuantity = Number(item.quantity);
    const newQuantity = currentQuantity + change;

    if (newQuantity < 1) return;

    const stock = Number(
      item.product?.available_stock ?? 0
    );

    if (newQuantity > stock) {
      setError(
        `Only ${stock} pieces are currently available.`
      );
      return;
    }

    try {
      setBusyItem(Number(item.id));
      setError("");

      const response = await cartApi.update(
        Number(item.id),
        newQuantity
      );

      syncCart(response.data || []);

      if (appliedCoupon) {
        setAppliedCoupon(null);
        setCouponMessage(
          "Cart quantity changed. Please reapply your coupon."
        );
      }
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

      syncCart(response.data || []);

      setSelectedIds((previous) =>
        previous.filter(
          (id) => id !== String(itemId)
        )
      );

      if (appliedCoupon) {
        setAppliedCoupon(null);
        setCouponMessage(
          "Cart updated. Please reapply your coupon."
        );
      }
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

  
  async function applyCoupon(code?: string) {
    const enteredCode = (code || couponCode)
      .trim()
      .toUpperCase();

    if (!enteredCode) {
      setCouponMessage("Please enter a coupon code.");
      return;
    }

    const allItemsSelected =
      items.length > 0 &&
      items.every((item) =>
        selectedIds.includes(String(item.id))
      );

    if (!allItemsSelected) {
      setCouponMessage(
        "Please select all cart products before applying a coupon."
      );
      return;
    }

    try {
      setCouponLoading(true);
      setCouponMessage("");
      setError("");

      const response: any =
        await cartApi.applyCoupon(enteredCode);

      // Backend response ko safely extract karo
      const couponData =
        response?.data?.data ??
        response?.data ??
        response;

      const appliedCode = String(
        couponData?.code ||
        couponData?.coupon?.code ||
        enteredCode
      );

      const discountAmount = Number(
        couponData?.discount_amount ??
        couponData?.discountAmount ??
        couponData?.coupon?.discount_amount ??
        0
      );

      if (
        !Number.isFinite(discountAmount) ||
        discountAmount <= 0
      ) {
        throw new Error(
          "Coupon discount could not be calculated."
        );
      }

      // Applied coupon state
      setAppliedCoupon({
        code: appliedCode,
        discount_amount: discountAmount,
      });

      setCouponCode(appliedCode);

      // Keep confirmation outside the applied coupon box.
      setCouponMessage(
        `Coupon applied successfully. You saved ${formatPrice(discountAmount)}.`
      );

      localStorage.removeItem(
        "elarvyn_pending_coupon"
      );
    } catch (err) {
      setAppliedCoupon(null);

      setCouponMessage(
        err instanceof Error
          ? err.message
          : "Unable to apply coupon."
      );
    } finally {
      setCouponLoading(false);
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponMessage("Coupon removed successfully.");

    localStorage.removeItem(
      "elarvyn_pending_coupon"
    );
  }

  async function moveToWishlist(item: CartItem) {
    try {
      setError("");

      const saved = JSON.parse(
        localStorage.getItem(
          "elarvyn_wishlist"
        ) || "[]"
      );

      const wishlistItems = Array.isArray(saved)
        ? saved
        : [];

      const productId = String(item.product_id);

      const alreadyExists = wishlistItems.some(
        (product: {
          id: number | string;
        }) => String(product.id) === productId
      );

      if (!alreadyExists) {
        wishlistItems.push({
          id: item.product?.id,
          name: item.product?.name,
          slug: item.product?.slug,
          price: item.unit_price,
          featured_image: item.product?.image,
        });

        localStorage.setItem(
          "elarvyn_wishlist",
          JSON.stringify(wishlistItems)
        );

        window.dispatchEvent(
          new Event("elarvyn-wishlist-updated")
        );
      }

      await removeItem(Number(item.id));
    } catch {
      setError(
        "Unable to move this product to wishlist."
      );
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] text-[#211a14]">
      <Header variant="inner" />

      <section className="mx-auto max-w-[1200px] px-4 pb-12 pt-28 sm:px-8 sm:pb-20 sm:pt-36 lg:px-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 text-[10px] tracking-[0.12em] text-[#928477] sm:mb-8 sm:text-xs sm:tracking-[0.15em]"
        >
          <Link
            href="/"
            className="hover:text-[#a17c43]"
          >
            HOME
          </Link>

          <span className="mx-3">/</span>

          <span className="text-[#a17c43]">
            SHOPPING BAG
          </span>
        </nav>

        {/* Page Heading */}
        <div className="mb-7 text-center sm:mb-12">
          <p className="text-xs tracking-[0.35em] text-[#a17c43]">
            ELARVYN · FINE JEWELLERY HOUSE
          </p>

          <h1 className="mt-3 font-serif text-3xl sm:mt-4 sm:text-5xl">
            Your Shopping Bag
          </h1>

          <p className="mt-2 text-xs text-[#82786d] sm:mt-4 sm:text-sm">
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
              className="mt-8 inline-block bg-[#211a14] px-9 py-4 text-xs tracking-[0.2em] text-white transition hover:bg-[#a17c43]"
            >
              EXPLORE JEWELLERY
            </Link>
          </div>
        ) : (
          /* Cart Products */
          <div className="grid grid-cols-1 gap-7 sm:gap-10 lg:grid-cols-[1fr_350px] lg:gap-12">
            <div>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#ded5c8] pb-4">
                <div>
                  <h2 className="text-xs tracking-[0.2em]">
                    YOUR SELECTION
                  </h2>

                  <p className="mt-2 text-xs text-[#82786d]">
                    {selectedItems.length} of {items.length} selected
                  </p>
                </div>

                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs tracking-[0.15em] text-[#a17c43] underline underline-offset-4 hover:text-[#211a14]"
                >
                  {allAvailableSelected
                    ? "DESELECT ALL"
                    : "SELECT AVAILABLE"}
                </button>
              </div>

              <div className="space-y-7">
                {items.map((item) => {
                  const image = getMediaUrl(
                    item.product?.image
                  );

                  const itemPrice = Number(
                    item.unit_price
                  );

                  const quantity = Number(
                    item.quantity
                  );

                  const available = isAvailable(item);

                  const selected = selectedIds.includes(
                    String(item.id)
                  );

                  const productHref =
                    item.product?.slug
                      ? `/products/${item.product.slug}`
                      : null;

                  return (
                    <article
                      key={item.id}
                      className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 border-b border-[#ded5c8] pb-5 sm:flex sm:gap-5 sm:pb-7"
                    >
                      {/* Selection + Product Image */}
                      <div className="flex items-start gap-2 sm:gap-3">
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={!available}
                          onChange={() =>
                            toggleItemSelection(item)
                          }
                          aria-label={`Select ${
                            item.product?.name ||
                            "product"
                          }`}
                          className="mt-3 h-4 w-4 shrink-0 accent-[#a17c43] disabled:cursor-not-allowed disabled:opacity-40"
                        />

                        <div className="h-[92px] w-[72px] min-w-[72px] shrink-0 overflow-hidden bg-[#eee8de] sm:h-40 sm:w-32 sm:min-w-0">
                          {image ? (
                            productHref ? (
                              <Link href={productHref}>
                                <img
                                  src={image}
                                  alt={
                                    item.product?.name ||
                                    "Jewellery"
                                  }
                                  className="h-full w-full object-cover transition duration-500 hover:scale-105"
                                />
                              </Link>
                            ) : (
                              <img
                                src={image}
                                alt={
                                  item.product?.name ||
                                  "Jewellery"
                                }
                                className="h-full w-full object-cover"
                              />
                            )
                          ) : (
                            <div className="flex h-full items-center justify-center font-serif text-5xl text-[#a17c43]">
                              E
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Product Details */}
                      <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-1 sm:gap-4">
                        <div>
                          <h3 className="font-serif text-base leading-snug sm:text-xl">
                            {productHref ? (
                              <Link
                                href={productHref}
                                className="transition hover:text-[#a17c43]"
                              >
                                {item.product?.name ||
                                  "Product unavailable"}
                              </Link>
                            ) : (
                              item.product?.name ||
                              "Product unavailable"
                            )}
                          </h3>

                          {item.product?.sku && (
                            <p className="mt-2 text-xs tracking-wider text-[#928477]">
                              SKU: {item.product.sku}
                            </p>
                          )}

                          <p className="mt-3 text-sm text-[#71675c]">
                            {formatPrice(itemPrice)}
                          </p>

                          {!available && (
                            <p className="mt-2 text-xs text-red-700">
                              Currently unavailable — please remove this item.
                            </p>
                          )}
                        </div>

                        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-3 sm:justify-between sm:gap-4">
                          {/* Quantity */}
                          <div className="flex h-8 items-center border border-[#d8cdbd] sm:h-10">
                            <button
                              type="button"
                              disabled={
                                quantity <= 1 ||
                                busyItem === Number(item.id) ||
                                !available
                              }
                              onClick={() =>
                                updateQuantity(item, -1)
                              }
                              className="h-full w-8 text-sm disabled:opacity-30 sm:w-10"
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>

                            <span className="w-6 text-center text-xs sm:w-8 sm:text-sm">
                              {quantity}
                            </span>

                            <button
                              type="button"
                              disabled={
                                quantity >=
                                  Number(
                                    item.product?.available_stock ??
                                      0
                                  ) ||
                                busyItem === Number(item.id) ||
                                !available
                              }
                              onClick={() =>
                                updateQuantity(item, 1)
                              }
                              className="h-full w-8 text-sm disabled:opacity-30 sm:w-10"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                            {/* Move to Wishlist */}
                            <button
                              type="button"
                              disabled={
                                busyItem === Number(item.id)
                              }
                              onClick={() =>
                                moveToWishlist(item)
                              }
                              className="text-left text-[10px] font-medium leading-5 tracking-[0.04em] text-[#9b7460] underline underline-offset-4 transition-colors duration-200 hover:text-red-700 disabled:opacity-40 sm:text-xs sm:tracking-[0.1em]"
                            >
                              MOVE TO WISHLIST
                            </button>

                            {/* Remove */}
                            <button
                              type="button"
                              disabled={
                                busyItem === Number(item.id)
                              }
                              onClick={() =>
                                removeItem(Number(item.id))
                              }
                              className="text-left text-[10px] leading-5 tracking-[0.08em] text-[#9b7460] underline underline-offset-4 hover:text-red-700 disabled:opacity-40 sm:text-xs sm:tracking-[0.15em]"
                            >
                              {busyItem === Number(item.id)
                                ? "PLEASE WAIT..."
                                : "REMOVE"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Line Total */}
                      <div className="hidden min-w-0 text-right sm:block sm:min-w-28">
                        <p className="font-serif text-lg">
                          {formatPrice(
                            Number(item.line_total)
                          )}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              <Link
                href="/products"
                className="mt-8 inline-block text-xs tracking-[0.2em] text-[#a17c43] hover:underline"
              >
                ← CONTINUE SHOPPING
              </Link>
            </div>

            {/* Order Summary */}
            <aside className="h-fit min-w-0 border border-[#ded5c8] bg-[#fffdf9] p-4 shadow-[0_8px_30px_rgba(48,35,20,0.06)] sm:p-7">
              <h2 className="font-serif text-xl sm:text-2xl">
                Order Summary
              </h2>

              {/* Coupon Section */}
              <div className="mt-7 border-b border-[#e8e0d5] pb-6">
                <h3 className="mb-3 text-xs tracking-[0.18em]">
                  COUPON CODE
                </h3>

                {!appliedCoupon ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(event) =>
                        setCouponCode(
                          event.target.value.toUpperCase()
                        )
                      }
                      placeholder="Enter coupon code"
                      className="min-w-0 flex-1 border border-[#d8cdbd] bg-[#faf8f4] px-3 py-3 text-xs outline-none focus:border-[#a17c43]"
                    />

                    <button
                      type="button"
                      onClick={() => applyCoupon()}
                      disabled={
                        couponLoading ||
                        !couponCode.trim()
                      }
                      className="min-h-10 shrink-0 rounded-sm border border-[#211a14] bg-[#211a14] px-4 text-[11px] font-semibold tracking-[0.12em] text-white shadow-[0_3px_10px_rgba(33,26,20,0.18)] transition-all duration-300 hover:!border-[#a17c43] hover:!bg-[#a17c43] hover:shadow-[0_5px_16px_rgba(161,124,67,0.25)] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#b99a68] focus:ring-offset-2 disabled:cursor-not-allowed disabled:border-[#211a14] disabled:bg-[#211a14] disabled:text-white disabled:opacity-100 sm:px-5"
                    >
                      {couponLoading
                        ? "APPLYING..."
                        : "APPLY"}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 border border-[#d8cdbd] bg-[#fffaf1] p-4">
                    <div>
                      <p className="text-xs font-medium text-[#a17c43]">
                        {appliedCoupon.code}
                      </p>

                      <p className="mt-1 text-xs text-[#82786d]">
                        APPLIED
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-xs tracking-wider text-[#9b7460] underline underline-offset-4 hover:text-red-700"
                    >
                      REMOVE
                    </button>
                  </div>
                )}

                {couponMessage && (
                  <p
                    role="status"
                    className={`mt-3 text-xs ${
                      appliedCoupon
                        ? "text-green-700"
                        : "text-[#9b7460]"
                    }`}
                  >
                    {couponMessage}
                  </p>
                )}

                <div className="mt-5">
                    <p className="mb-3 text-xs tracking-[0.15em] text-[#82786d]">
                      AVAILABLE OFFERS
                    </p>

                    {couponsLoading ? (
                      <p className="text-xs text-[#82786d]">
                        Loading offers...
                      </p>
                    ) : eligibleCoupons.length === 0 ? (
                      <p className="text-xs leading-6 text-[#82786d]">
                        No eligible offers for your current order.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {eligibleCoupons.map((coupon) => (
                          <div
                            key={coupon.id}
                            className="border border-[#e3d8c8] bg-[#fffdf9] p-4 transition-colors hover:border-[#b99a68]"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs font-medium tracking-wider text-[#a17c43]">
                                  {coupon.code}
                                </p>
                                {coupon.description && (
                                  <p className="mt-1 text-xs leading-5 text-[#82786d]">
                                    {coupon.description}
                                  </p>
                                )}
                                <p className="mt-1 text-xs text-[#82786d]">
                                  {coupon.discount_type === "percentage"
                                    ? `${Number(coupon.discount_value)}% OFF`
                                    : `${formatPrice(coupon.discount_value)} OFF`}
                                </p>
                                {Number(coupon.minimum_order_amount) > 0 && (
                                  <p className="mt-1 text-xs text-[#82786d]">
                                    Min. order {formatPrice(coupon.minimum_order_amount)}
                                  </p>
                                )}
                              </div>

                              <button
                                type="button"
                                disabled={
                                  couponLoading ||
                                  !allAvailableSelected ||
                                  appliedCoupon?.code === coupon.code
                                }
                                onClick={() => applyCoupon(coupon.code)}
                                className={`shrink-0 text-xs font-medium tracking-wider underline underline-offset-4 transition ${
                                  appliedCoupon?.code === coupon.code
                                    ? "cursor-default text-green-700 no-underline"
                                    : "text-[#a17c43] hover:text-[#211a14] disabled:cursor-not-allowed disabled:opacity-40"
                                }`}
                              >
                                {appliedCoupon?.code === coupon.code
                                  ? "APPLIED"
                                  : appliedCoupon
                                    ? "APPLY OFFER"
                                    : "APPLY OFFER"}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              </div>

              {/* Selected Products */}
              <div className="mt-7 flex justify-between border-b border-[#e8e0d5] pb-5 text-sm">
                <span className="text-[#82786d]">
                  Selected products
                </span>

                <span>{selectedItems.length}</span>
              </div>

              {/* Subtotal */}
              <div className="mt-5 flex justify-between text-sm">
                <span className="text-[#82786d]">
                  Subtotal
                </span>

                <span className="font-medium">
                  {formatPrice(selectedSubtotal)}
                </span>
              </div>

              {/* Coupon Discount */}
              {appliedCoupon && (
                <div className="mt-5 flex justify-between text-sm">
                  <span className="text-[#82786d]">
                    Coupon ({appliedCoupon.code})
                  </span>

                  <span className="text-green-700">
                    −{formatPrice(couponDiscount)}
                  </span>
                </div>
              )}

              {/* Shipping */}
              <div className="mt-5 flex justify-between text-sm">
                <span className="text-[#82786d]">
                  Shipping
                </span>

                <span className="text-[#a17c43]">
                  Calculated at checkout
                </span>
              </div>

              {/* Total */}
              <div className="mt-7 flex justify-between border-t border-[#ded5c8] pt-6">
                <span className="font-serif text-base leading-snug sm:text-xl">
                  Total
                </span>

                <span className="font-serif text-base leading-snug sm:text-xl">
                  {formatPrice(finalTotal)}
                </span>
              </div>

              <Link
                href="/checkout"
                aria-disabled={selectedItems.length === 0}
                className={`mt-6 flex min-h-12 w-full items-center justify-center bg-[#211a14] px-4 py-4 text-center text-[11px] font-semibold tracking-[0.12em] text-white transition duration-300 hover:bg-[#a17c43] focus:outline-none focus:ring-2 focus:ring-[#a17c43] focus:ring-offset-2 sm:mt-8 sm:py-5 sm:text-xs sm:tracking-[0.18em] ${
                  selectedItems.length === 0
                    ? "pointer-events-none opacity-50"
                    : ""
                }`}
              >
                CONTINUE TO CHECKOUT · {formatPrice(finalTotal)}
              </Link>

              <p className="mt-5 text-center text-xs leading-6 text-[#928477]">
                Your selected pieces and applied coupon will be
                reviewed at checkout.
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
          excludeProductIds={items.map((item) =>
            Number(item.product_id)
          )}
        />
      </section>
    </main>
  );
}

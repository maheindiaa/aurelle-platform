
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import Header from "@/components/Header";
import DeliveryAddress from "@/components/store/checkout/DeliveryAddress";
import DeliveryOption from "@/components/store/checkout/DeliveryOption";

import { cartApi } from "@/lib/store/cart-api";
import { getMediaUrl } from "@/lib/store/media";

import type { CartItem } from "@/types/store/cart";
import type {
  Address,
  DeliveryOptionValue,
} from "@/components/store/checkout/checkout-types";

const money = (value: number | string) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartError, setCartError] = useState("");

  const [selectedAddress, setSelectedAddress] =
    useState<Address | null>(null);

  const [delivery, setDelivery] =
    useState<DeliveryOptionValue>("standard");

  const [submitting, setSubmitting] = useState(false);

  const loadCart = useCallback(async () => {
    try {
      setLoading(true);
      setCartError("");

      const response = await cartApi.get();
      const cartItems = response.data || [];

      setItems(cartItems);
    } catch (error) {
      setCartError(
        error instanceof Error
          ? error.message
          : "Unable to load your shopping bag."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCart();

    const savedDelivery = sessionStorage.getItem(
      "elarvyn_checkout_delivery"
    );

    if (
      savedDelivery === "standard" ||
      savedDelivery === "express"
    ) {
      setDelivery(savedDelivery);
    }

    const savedAddress = sessionStorage.getItem(
      "elarvyn_checkout_address"
    );

    if (savedAddress) {
      try {
        setSelectedAddress(JSON.parse(savedAddress));
      } catch {
        sessionStorage.removeItem(
          "elarvyn_checkout_address"
        );
      }
    }
  }, [loadCart]);

  const subtotal = items.reduce((total, item) => {
    const lineTotal = Number(item.line_total);

    if (Number.isFinite(lineTotal) && lineTotal > 0) {
      return total + lineTotal;
    }

    return (
      total +
      Number(item.unit_price || 0) *
        Number(item.quantity || 0)
    );
  }, 0);

  const itemCount = items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  // Shipping charges and discounts must be confirmed
  // by the backend/order calculation.
  const discount = 0;
  const deliveryCharge = 0;
  const estimatedTotal = Math.max(
    0,
    subtotal - discount + deliveryCharge
  );

  function continueToPayment() {
    if (items.length === 0) {
      alert("Your shopping bag is empty.");
      return;
    }

    if (!selectedAddress) {
      alert("Please select or add a delivery address.");
      return;
    }

    sessionStorage.setItem(
      "elarvyn_checkout_address_id",
      String(selectedAddress.id)
    );

    sessionStorage.setItem(
      "elarvyn_checkout_address",
      JSON.stringify(selectedAddress)
    );

    sessionStorage.setItem(
      "elarvyn_checkout_delivery",
      delivery
    );

    // Save contact details from the selected delivery address.
    // The payment page reads this key to enable order placement.
    sessionStorage.setItem(
      "elarvyn_checkout_contact",
      JSON.stringify({
        fullName: selectedAddress.full_name || "",
        phone: selectedAddress.phone || "",
        email: "",
      })
    );

    window.location.href = "/checkout/payment";
  }

  return (
    <>
      <Header variant="inner" />

      <main className="min-h-screen bg-[#f6f1e9] text-[#17120e]">
        <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-32 sm:px-8 sm:pb-16 sm:pt-36 lg:px-12">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-2 text-xs tracking-[0.08em] text-[#817568] sm:mb-8 sm:gap-3"
          >
            <Link
              href="/"
              className="transition hover:text-[#a17c43]"
            >
              Home
            </Link>

            <span>/</span>

            <Link
              href="/cart"
              className="transition hover:text-[#a17c43]"
            >
              Shopping Bag
            </Link>

            <span>/</span>

            <span className="font-medium text-[#a17c43]">
              Checkout
            </span>
          </nav>

          {/* Heading */}
          <header className="mb-7 border-b border-[#ded4c5] pb-6 sm:mb-10 sm:pb-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.28em] text-[#9a7137]">
                  ELARVYN · Fine Jewellery House
                </p>

                <h1 className="mt-3 font-serif text-3xl font-normal leading-tight sm:text-4xl lg:text-5xl">
                  Secure Checkout
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-6 text-[#716456]">
                  Complete your delivery details and prepare
                  your jewellery order.
                </p>
              </div>

              <p className="flex items-center gap-2 text-xs text-[#817568]">
                <span className="text-[#a17c43]">◇</span>
                Secure & encrypted checkout
              </p>
            </div>
          </header>

          {/* Checkout Progress */}
          <div className="mb-7 grid grid-cols-3 border-b border-[#ded4c5] sm:mb-10">
            <div className="border-b-2 border-[#a17c43] pb-4">
              <span className="flex items-center gap-2 text-xs font-medium tracking-[0.08em] text-[#17120e] sm:text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#a17c43] text-xs text-white">
                  1
                </span>
                Information
              </span>
            </div>

            <div className="pb-4 text-center">
              <span className="inline-flex items-center gap-2 text-xs tracking-[0.08em] text-[#817568] sm:text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#d7c9b4] text-xs">
                  2
                </span>
                Payment
              </span>
            </div>

            <div className="pb-4 text-right">
              <span className="inline-flex items-center gap-2 text-xs tracking-[0.08em] text-[#817568] sm:text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#d7c9b4] text-xs">
                  3
                </span>
                Confirmation
              </span>
            </div>
          </div>

          {cartError && (
            <div
              role="alert"
              className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {cartError}

              <button
                type="button"
                onClick={loadCart}
                className="ml-3 underline underline-offset-4"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="border border-[#e3d9ca] bg-white py-20 text-center">
              <p className="font-serif text-xl text-[#a17c43]">
                Preparing your order...
              </p>
              <p className="mt-3 text-sm text-[#817568]">
                Loading your selected jewellery
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="border border-[#e3d9ca] bg-white px-5 py-16 text-center sm:py-20">
              <p className="font-serif text-3xl">
                Your shopping bag is empty
              </p>

              <p className="mt-4 text-sm text-[#817568]">
                Add a piece of jewellery before proceeding.
              </p>

              <Link
                href="/products"
                className="mt-7 inline-flex min-h-12 items-center justify-center border border-[#c9a875] bg-[#17120e] px-8 text-xs font-medium uppercase tracking-[0.15em] text-[#f6f1e9] transition hover:bg-[#c9a875] hover:text-[#17120e]"
              >
                Explore Jewellery
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_410px]">
              {/* LEFT: Checkout Details */}
              <div className="min-w-0 space-y-5 sm:space-y-6">
                {/* Delivery Address */}
                <section className="border border-[#e3d9ca] bg-white p-4 sm:p-6">
                  <DeliveryAddress
                    selectedAddress={selectedAddress}
                    onSelect={setSelectedAddress}
                  />
                </section>

                {/* Delivery Option */}
                <section className="border border-[#e3d9ca] bg-white p-4 sm:p-6">
                  <DeliveryOption
                    value={delivery}
                    onChange={setDelivery}
                  />
                </section>

                {/* Selected Products */}
                <section className="border border-[#e3d9ca] bg-white p-4 sm:p-6">
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#e8e0d5] pb-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9a7137]">
                        Your Selection
                      </p>

                      <h2 className="mt-2 font-serif text-xl sm:text-2xl">
                        Order Details
                      </h2>
                    </div>

                    <p className="text-xs text-[#817568]">
                      {itemCount}{" "}
                      {itemCount === 1 ? "item" : "items"} in
                      your bag
                    </p>
                  </div>

                  <div className="divide-y divide-[#e8e0d5]">
                    {items.map((item) => {
                      const product = item.product;
                      const image = getMediaUrl(
                        product?.image
                      );

                      const quantity = Number(
                        item.quantity || 0
                      );

                      const lineTotal =
                        Number(item.line_total) ||
                        Number(item.unit_price) * quantity;

                      return (
                        <article
                          key={item.id}
                          className="flex gap-3 py-4 first:pt-0 last:pb-0 sm:gap-5"
                        >
                          <div className="h-24 w-20 shrink-0 overflow-hidden bg-[#eee7dc] sm:h-28 sm:w-24">
                            {image ? (
                              <img
                                src={image}
                                alt={product?.name || "Jewellery"}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center font-serif text-3xl text-[#a17c43]">
                                E
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="font-serif text-base leading-snug sm:text-lg">
                              {product?.name ||
                                "Product unavailable"}
                            </h3>

                            {product?.sku && (
                              <p className="mt-1.5 text-xs tracking-[0.08em] text-[#817568]">
                                SKU: {product.sku}
                              </p>
                            )}

                            <p className="mt-2 text-xs text-[#817568]">
                              Quantity: {quantity}
                            </p>

                            <p className="mt-3 text-sm font-medium">
                              {money(lineTotal)}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="mt-5 border-t border-[#e8e0d5] pt-4">
                    <Link
                      href="/cart"
                      className="text-xs font-medium uppercase tracking-[0.12em] text-[#9a7137] underline underline-offset-4 transition hover:text-[#17120e]"
                    >
                      ← Return to Shopping Bag
                    </Link>
                  </div>
                </section>
              </div>

              {/* RIGHT: Order Summary */}
              <aside className="h-fit border border-[#e3d9ca] bg-white p-5 shadow-[0_8px_30px_rgba(48,35,20,0.05)] sm:p-7 lg:sticky lg:top-28">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#9a7137]">
                  Order Summary
                </p>

                <h2 className="mt-2 font-serif text-2xl">
                  Your Order
                </h2>

                <p className="mt-2 text-xs text-[#817568]">
                  {itemCount} items in your bag
                </p>

                <div className="mt-5 space-y-4 border-y border-[#e8e0d5] py-5 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#817568]">
                      Subtotal
                    </span>
                    <span className="text-right">
                      {money(subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#817568]">
                      Promotional Savings
                    </span>
                    <span className="text-right text-green-700">
                      {discount > 0
                        ? `−${money(discount)}`
                        : "Applied at payment"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#817568]">
                      Delivery
                    </span>
                    <span className="text-right">
                      {delivery === "standard"
                        ? "FREE"
                        : "Confirmed at order"}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-[#817568]">
                      Taxes
                    </span>
                    <span className="text-right text-xs text-[#817568]">
                      As applicable
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-start justify-between gap-4">
                  <span className="text-sm font-medium">
                    Subtotal Payable
                  </span>

                  <span className="font-serif text-xl text-[#9a7137]">
                    {money(estimatedTotal)}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-5 text-[#817568]">
                  Final payable amount, applicable taxes,
                  discounts and delivery charges will be
                  confirmed during order calculation.
                </p>

                <button
                  type="button"
                  disabled={
                    submitting ||
                    !selectedAddress ||
                    items.length === 0
                  }
                  onClick={continueToPayment}
                  className="mt-5 w-full bg-[#17130f] px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-all duration-300 ease-in-out hover:bg-[#C6A15B] hover:text-white hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#b08a4a] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#17130f] disabled:text-white disabled:opacity-100"
                >
                  {submitting
                    ? "Please wait..."
                    : "Continue to Payment"}
                </button>

                <div className="mt-5 text-center">
                  <p className="text-xs leading-5 text-[#817568]">
                    Secure checkout · Carefully packed
                  </p>
                  <p className="text-xs leading-5 text-[#817568]">
                    Made to be treasured
                  </p>
                </div>

                <Link
                  href="/cart"
                  className="mt-6 block text-center text-xs font-medium uppercase tracking-[0.12em] text-[#9a7137] underline underline-offset-4 transition hover:text-[#17120e]"
                >
                  Return to Shopping Bag
                </Link>
              </aside>
            </div>
          )}

          {/* Footer */}
          <footer className="mt-10 border-t border-[#ded4c5] pt-6 text-center sm:mt-14">
            <p className="font-serif text-sm tracking-[0.08em] text-[#817568]">
              ELARVYN
            </p>

            <p className="mt-2 text-xs text-[#817568]">
              Timeless by Design. Eternal by Nature.
            </p>
          </footer>
        </div>
      </main>
    </>
  );
}

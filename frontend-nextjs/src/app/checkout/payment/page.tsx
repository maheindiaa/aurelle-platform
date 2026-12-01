"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Header from "@/components/Header";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

const CART_TOKEN_KEY = "elarvyn_cart_token";

type PaymentMethod = "cod" | "upi";

type CheckoutContact = {
  fullName: string;
  phone: string;
  email: string;
};

type CheckoutAddress = {
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  landmark?: string;
  city: string;
  state: string;
  postal_code: string;
};

type OrderResult = {
  order_id?: number | string;
  order_number?: string;
  total_amount?: number | string;
  payment_method?: PaymentMethod;
  payment_status?: string;
};

type UpiDetails = {
  upi_id?: string;
  merchant_name?: string;
  instructions?: string;
  qr?: {
    id?: number | string;
    title?: string;
    image_url?: string;
    image_path?: string;
  } | null;
};

function formatINR(value: number | string | undefined): string {
  const amount = Number(value ?? 0);
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function resolveQrUrl(qr?: UpiDetails["qr"]): string {
  if (!qr) return "";

  if (qr.image_url) {
    if (/^https?:\/\//i.test(qr.image_url)) return qr.image_url;
    return `${API_URL}/${qr.image_url.replace(/^\/+/, "")}`;
  }

  if (qr.id !== undefined) {
    return `${API_URL}/api/payment/qr-image/${qr.id}`;
  }

  if (qr.image_path) {
    if (/^https?:\/\//i.test(qr.image_path)) return qr.image_path;
    return `${API_URL}/${qr.image_path.replace(/^\/+/, "")}`;
  }

  return "";
}

export default function CheckoutPaymentPage() {
  const [contact, setContact] = useState<CheckoutContact | null>(null);
  const [address, setAddress] = useState<CheckoutAddress | null>(null);
  const [delivery, setDelivery] = useState("standard");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cod");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<OrderResult | null>(null);

  const [upiDetails, setUpiDetails] = useState<UpiDetails | null>(null);
  const [upiLoading, setUpiLoading] = useState(false);
  const [payerName, setPayerName] = useState("");
  const [utr, setUtr] = useState("");
  const [utrLoading, setUtrLoading] = useState(false);
  const [utrSubmitted, setUtrSubmitted] = useState(false);
  const [utrError, setUtrError] = useState("");

  useEffect(() => {
    try {
      const savedContact = sessionStorage.getItem(
        "elarvyn_checkout_contact"
      );
      const savedAddress = sessionStorage.getItem(
        "elarvyn_checkout_address"
      );
      const savedDelivery = sessionStorage.getItem(
        "elarvyn_checkout_delivery"
      );

      if (savedContact) setContact(JSON.parse(savedContact));
      if (savedAddress) setAddress(JSON.parse(savedAddress));
      if (savedDelivery) setDelivery(savedDelivery);
    } catch {
      setError("Checkout details could not be loaded. Please try again.");
    }
  }, []);

  useEffect(() => {
    if (!order || order.payment_method !== "upi") return;

    let cancelled = false;

    async function loadUpiDetails() {
      setUpiLoading(true);
      setUtrError("");

      try {
        const response = await fetch(`${API_URL}/api/payment/upi-details`, {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
          throw new Error(
            result.message || "Unable to load UPI payment details."
          );
        }

        const details = result.data ?? result;

        if (!cancelled) {
          setUpiDetails(details);
        }
      } catch (err) {
        if (!cancelled) {
          setUtrError(
            err instanceof Error
              ? err.message
              : "Unable to load UPI payment details."
          );
        }
      } finally {
        if (!cancelled) setUpiLoading(false);
      }
    }

    loadUpiDetails();

    return () => {
      cancelled = true;
    };
  }, [order]);

  async function confirmOrder() {
    if (loading || order) return;

    setError("");

    if (!contact || !address) {
      setError(
        "Delivery and contact details are missing. Please go back to checkout."
      );
      return;
    }

    const cartToken = localStorage.getItem(CART_TOKEN_KEY);

    if (!cartToken) {
      setError(
        "Your shopping cart session has expired. Please return to your cart."
      );
      return;
    }

    const addressParts = [
      address.address_line_1,
      address.address_line_2,
      address.landmark,
    ].filter(Boolean);

    const payload = {
      name: contact.fullName || address.full_name,
      email: contact.email,
      phone: contact.phone || address.phone,
      shipping_address: {
        address: addressParts.join(", "),
        city: address.city,
        state: address.state,
        pincode: address.postal_code,
      },
      billing_address: {},
      notes: `Delivery: ${delivery}`,
      payment_method: paymentMethod,
    };

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/checkout`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-Cart-Token": cartToken,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(
          result.message || "Unable to place your order."
        );
      }

      const orderData = result.data ?? result;

      setOrder({
        ...orderData,
        payment_method: orderData.payment_method ?? paymentMethod,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while placing your order."
      );
    } finally {
      setLoading(false);
    }
  }

  async function submitUtr(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!order?.order_number || utrLoading || utrSubmitted) return;

    setUtrError("");

    const phone = contact?.phone || address?.phone || "";

    if (!payerName.trim()) {
      setUtrError("Please enter the name used in your UPI payment.");
      return;
    }

    if (!utr.trim()) {
      setUtrError("Please enter your UPI transaction reference / UTR.");
      return;
    }

    try {
      setUtrLoading(true);

      const response = await fetch(`${API_URL}/api/payment/submit-utr`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order_number: order.order_number,
          phone,
          payer_name: payerName.trim(),
          transaction_reference: utr.trim(),
          amount: Number(order.total_amount),
        }),
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(
          result.message || "Unable to submit your payment reference."
        );
      }

      setUtrSubmitted(true);
    } catch (err) {
      setUtrError(
        err instanceof Error
          ? err.message
          : "Something went wrong while submitting your UTR."
      );
    } finally {
      setUtrLoading(false);
    }
  }

  const breadcrumb = (
    <nav
      aria-label="Breadcrumb"
      className="mb-6 flex flex-wrap items-center gap-2 text-xs tracking-[0.08em] text-[#817568] sm:mb-8 sm:gap-3"
    >
      <Link href="/" className="transition hover:text-[#a17c43]">
        Home
      </Link>
      <span>/</span>
      <Link href="/cart" className="transition hover:text-[#a17c43]">
        Shopping Bag
      </Link>
      <span>/</span>
      <Link href="/checkout" className="transition hover:text-[#a17c43]">
        Checkout
      </Link>
      <span>/</span>
      <span className="font-medium text-[#a17c43]">Payment</span>
    </nav>
  );

  const siteFooter = (
    <footer className="mt-12 border-t border-[#ded4c5] py-8 text-center">
      <p className="font-serif text-sm tracking-[0.12em] text-[#817568]">
        ELARVYN
      </p>
      <p className="mt-2 text-xs text-[#817568]">
        Timeless by Design. Eternal by Nature.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-4 text-[11px] text-[#817568]">
        <Link href="/account/orders" className="hover:text-[#a17c43]">
          Order History
        </Link>
        <Link href="/contact" className="hover:text-[#a17c43]">
          Contact
        </Link>
        <Link href="/" className="hover:text-[#a17c43]">
          Continue Shopping
        </Link>
      </div>
    </footer>
  );

  if (order) {
    const isUpiOrder = order.payment_method === "upi";
    const qrUrl = resolveQrUrl(upiDetails?.qr);
  
    return (
      <>
        <Header variant="inner" />
        <main className="min-h-screen bg-[#f6f1e9] px-4 pb-12 pt-28 text-[#17120e] sm:px-8 sm:pt-32 lg:px-12">
          <div className="mx-auto max-w-[1440px]">
            {breadcrumb}

            <div className="mx-auto max-w-2xl border border-[#ded4c5] bg-white p-6 text-center sm:p-10">
              <p className="text-xs uppercase tracking-[0.25em] text-[#9b8053]">
                ELARVYN · Fine Jewellery House
              </p>

              <h1 className="mt-5 font-serif text-3xl sm:text-4xl">
                Order Placed
              </h1>

              <p className="mt-3 text-sm leading-6 text-[#777067]">
                Thank you for choosing ELARVYN. Your order has been created
                successfully.
              </p>

              {order.order_number && (
                <div className="mt-7 border-y border-[#e5dfd4] py-5">
                  <p className="text-xs text-[#777067]">Order Number</p>
                  <p className="mt-2 break-all text-lg font-medium">
                    {order.order_number}
                  </p>
                </div>
              )}

              <div className="mt-5 space-y-2 text-sm">
                <p>
                  Order Total:{" "}
                  <span className="font-medium text-[#9b8053]">
                    ₹{formatINR(order.total_amount)}
                  </span>
                </p>
                <p className="text-xs text-[#777067]">
                  Payment Method: {isUpiOrder ? "UPI" : "Cash on Delivery"}
                </p>
              </div>

              {isUpiOrder ? (
                <section className="mt-6 border border-[#e5dfd4] bg-[#fcf8f2] p-4 text-left sm:p-6">
                  <div className="text-center">
                    <p className="text-sm font-medium">Complete UPI Payment</p>
                    <p className="mt-2 text-xs leading-5 text-[#777067]">
                      Scan this QR code with your UPI app and pay the exact
                      order amount shown below.
                    </p>
                    <p className="mt-4 font-serif text-2xl text-[#9b8053]">
                      ₹{formatINR(order.total_amount)}
                    </p>
                  </div>

                  {upiLoading ? (
                    <p className="py-8 text-center text-sm text-[#777067]">
                      Loading secure payment details…
                    </p>
                  ) : (
                    <div className="mt-5">
                      {qrUrl ? (
                        <div className="mx-auto w-fit border border-[#e5dfd4] bg-white p-3">
                          {/* Backend-hosted QR image */}
                          <img
                            src={qrUrl}
                            alt="ELARVYN UPI payment QR code"
                            className="h-56 w-56 object-contain sm:h-64 sm:w-64"
                          />
                        </div>
                      ) : (
                        <p className="border border-amber-200 bg-amber-50 p-3 text-center text-xs text-amber-800">
                          UPI QR code is not configured in the admin panel yet.
                        </p>
                      )}

                      <div className="mt-4 space-y-2 text-center text-xs text-[#716456]">
                        {upiDetails?.merchant_name && (
                          <p>
                            Payee:{" "}
                            <span className="font-medium text-[#24211d]">
                              {upiDetails.merchant_name}
                            </span>
                          </p>
                        )}
                        {upiDetails?.upi_id && (
                          <p>
                            UPI ID:{" "}
                            <span className="font-medium text-[#24211d]">
                              {upiDetails.upi_id}
                            </span>
                          </p>
                        )}
                        {upiDetails?.instructions && (
                          <p className="leading-5">{upiDetails.instructions}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {utrSubmitted ? (
                    <div className="mt-6 border border-[#d8c7a5] bg-white p-5 text-center">
                      <p className="text-sm font-medium text-[#8a6b35]">
                        Payment Reference Submitted
                      </p>
                      <p className="mt-2 text-xs leading-5 text-[#777067]">
                        Your payment details have been submitted successfully.
                        ELARVYN admin will verify the transaction. Your order
                        payment status will change after admin approval.
                      </p>
                      <p className="mt-3 text-xs font-semibold text-[#9b8053]">
                        Payment Status: Pending Verification
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={submitUtr} className="mt-6">
                      <h2 className="text-sm font-medium">
                        Submit Payment Details
                      </h2>
                      <p className="mt-2 text-xs leading-5 text-[#777067]">
                        After paying, enter the payer name and UTR/reference
                        number shown in your UPI app.
                      </p>

                      <label className="mt-4 block text-xs text-[#716456]">
                        Name shown in UPI payment
                        <input
                          type="text"
                          value={payerName}
                          onChange={(event) => setPayerName(event.target.value)}
                          autoComplete="name"
                          required
                          maxLength={100}
                          placeholder="Enter payer name"
                          className="mt-2 w-full border border-[#ded4c5] bg-white px-3 py-3 text-sm text-[#24211d] outline-none transition focus:border-[#b08a4a]"
                        />
                      </label>

                      <label className="mt-4 block text-xs text-[#716456]">
                        UTR / Transaction Reference
                        <input
                          type="text"
                          value={utr}
                          onChange={(event) => setUtr(event.target.value)}
                          required
                          maxLength={100}
                          placeholder="Enter UTR / transaction ID"
                          className="mt-2 w-full border border-[#ded4c5] bg-white px-3 py-3 text-sm text-[#24211d] outline-none transition focus:border-[#b08a4a]"
                        />
                      </label>

                      <div className="mt-4 border border-[#e5dfd4] bg-white p-3 text-xs">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[#777067]">Amount paid</span>
                          <span className="font-semibold text-[#24211d]">
                            ₹{formatINR(order.total_amount)}
                          </span>
                        </div>
                      </div>

                      {utrError && (
                        <p
                          role="alert"
                          className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                        >
                          {utrError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={utrLoading || upiLoading || !qrUrl}
                        className="mt-5 w-full bg-[#17130f] px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-[#b08a4a] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {utrLoading
                          ? "Submitting Reference…"
                          : "Submit UTR for Verification"}
                      </button>
                    </form>
                  )}
                </section>
              ) : (
                <div className="mt-6 border border-[#e5dfd4] bg-[#fcf8f2] p-4">
                  <p className="text-sm font-medium">Cash on Delivery</p>
                  <p className="mt-2 text-xs leading-5 text-[#777067]">
                    You can pay when your jewellery order is delivered.
                  </p>
                </div>
              )}

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/account/orders"
                  className="inline-flex items-center justify-center bg-[#171411] px-8 py-4 text-xs tracking-[0.15em] text-white transition hover:bg-[#9b7135]"
                >
                  VIEW ORDER HISTORY
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center border border-[#d8c7a5] px-8 py-4 text-xs tracking-[0.15em] text-[#5d4930] transition hover:bg-[#f7f1e7]"
                >
                  CONTINUE SHOPPING
                </Link>
              </div>
            </div>

            {siteFooter}
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Header variant="inner" />

      <main className="min-h-screen bg-[#f6f1e9] px-4 pb-12 pt-28 text-[#17120e] sm:px-8 sm:pb-16 sm:pt-32 lg:px-12">
        <div className="mx-auto max-w-[1440px]">
          {breadcrumb}

          <header className="mb-7 border-b border-[#ded4c5] pb-6 sm:mb-10 sm:pb-8">
            <p className="text-xs font-medium uppercase tracking-[0.28em] text-[#9a7137]">
              ELARVYN · Fine Jewellery House
            </p>
            <h1 className="mt-3 font-serif text-3xl font-normal leading-tight sm:text-4xl lg:text-5xl">
              Secure Payment
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#716456]">
              Choose your preferred payment method to complete your jewellery
              order.
            </p>
          </header>

          <section className="mx-auto max-w-3xl border border-[#ded4c5] bg-white p-5 sm:p-8">
            <h2 className="text-base font-medium">Payment Method</h2>

            <div className="mt-4 space-y-3">
              <label
                className={`block cursor-pointer border p-4 transition-all duration-300 ${
                  paymentMethod === "cod"
                    ? "border-[#b08a4a] bg-[#fcf8f2]"
                    : "border-[#e5dfd4] hover:border-[#b08a4a]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-1 accent-[#b08a4a]"
                  />
                  <div>
                    <p className="text-sm font-medium">Cash on Delivery (COD)</p>
                    <p className="mt-1 text-xs leading-5 text-[#777067]">
                      Pay at your doorstep when your jewellery arrives.
                    </p>
                  </div>
                </div>
              </label>

              <label
                className={`block cursor-pointer border p-4 transition-all duration-300 ${
                  paymentMethod === "upi"
                    ? "border-[#b08a4a] bg-[#fcf8f2]"
                    : "border-[#e5dfd4] hover:border-[#b08a4a]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="payment"
                    value="upi"
                    checked={paymentMethod === "upi"}
                    onChange={() => setPaymentMethod("upi")}
                    className="mt-1 accent-[#b08a4a]"
                  />
                  <div>
                    <p className="text-sm font-medium">UPI Payment</p>
                    <p className="mt-1 text-xs leading-5 text-[#777067]">
                      Pay using Google Pay, PhonePe, Paytm or any UPI app.
                    </p>
                  </div>
                </div>
              </label>

              <div className="cursor-not-allowed border border-[#e5dfd4] bg-[#f8f6f1] p-4 opacity-70">
                <div className="flex items-center gap-3">
                  <input type="radio" disabled className="accent-[#9b8053]" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-[#24211d]">
                        Credit / Debit Card
                      </p>
                      <span className="border border-[#d8c7a2] px-2 py-1 text-[9px] uppercase tracking-wider text-[#9b8053]">
                        Coming Soon
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#777067]">
                      Card payments will be available soon.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs text-[#777067]">
              Delivery choice: {delivery === "express" ? "Express" : "Standard"}
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={loading || !contact || !address}
              onClick={confirmOrder}
              className="mt-5 w-full bg-[#17130f] px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-all duration-300 ease-in-out hover:bg-[#b08a4a] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#b08a4a] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Placing Order..."
                : paymentMethod === "upi"
                  ? "Place Order · UPI"
                  : "Place Order · Cash on Delivery"}
            </button>
          </section>

          <Link
            href="/checkout"
            className="mt-4 inline-block text-xs text-[#9b8053] transition hover:underline"
          >
            ← Back to delivery details
          </Link>

          {siteFooter}
        </div>
      </main>
    </>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import InfoPageLayout from "@/components/store/InfoPageLayout";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

type OrderItem = {
  id: number;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: string | number;
  line_total: string | number;
};

type Address = Record<string, unknown> | string | null;

type Order = {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  subtotal: string | number;
  discount_amount: string | number;
  coupon_code?: string;
  shipping_amount: string | number;
  tax_amount: string | number;
  total_amount: string | number;
  customer_email?: string;
  customer_phone?: string;
  shipping_address: Address;
  billing_address: Address;
  created_at?: string;
  updated_at?: string;
  notes?: string;
  items: OrderItem[];
};

type ApiResponse = {
  status: string;
  message: string;
  data: Order | null;
};

const money = (value: string | number | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const formatDate = (value?: string) => {
  if (!value) return "Not available";

  const date = new Date(value.replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const titleCase = (value?: string) => {
  if (!value) return "Not available";

  return value
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

function AddressDetails({
  title,
  address,
}: {
  title: string;
  address: Address;
}) {
  let parsed: Record<string, unknown> = {};

  if (typeof address === "string") {
    try {
      parsed = JSON.parse(address);
    } catch {
      parsed = { address };
    }
  } else if (address && typeof address === "object") {
    parsed = address;
  }

  const entries = Object.entries(parsed).filter(
    ([, value]) =>
      value !== null &&
      value !== undefined &&
      String(value).trim() !== ""
  );

  return (
    <div className="border border-[#e5dbce] bg-white/60 p-5">
      <h3 className="mb-4 text-xs font-semibold tracking-[0.18em] text-[#9b7847]">
        {title}
      </h3>

      {entries.length > 0 ? (
        <div className="space-y-2 text-sm leading-6 text-[#51483f]">
          {entries.map(([key, value]) => (
            <p key={key}>
              <span className="font-medium text-[#211a14]">
                {titleCase(key)}:
              </span>{" "}
              {String(value)}
            </p>
          ))}
        </div>
      ) : (
        <p className="text-sm text-[#71675c]">
          Address information is not available.
        </p>
      )}
    </div>
  );
}

function OrderTimeline({ status }: { status: string }) {
  const steps = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
  ];

  const normalized = (status || "").toLowerCase();

  const aliases: Record<string, string> = {
    paid: "confirmed",
    packed: "processing",
    dispatched: "shipped",
    out_for_delivery: "shipped",
  };

  const current = aliases[normalized] || normalized;
  const currentIndex = steps.indexOf(current);
  const isCancelled = current === "cancelled";
  const isReturned = current === "returned";

  return (
    <div className="border border-[#e5dbce] bg-white/60 p-5 sm:p-7">
      <h3 className="mb-6 font-serif text-2xl text-[#211a14]">
        Order Journey
      </h3>

      {isCancelled || isReturned ? (
        <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Order {titleCase(current)}.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-5">
          {steps.map((step, index) => {
            const completed = currentIndex >= 0 && index <= currentIndex;

            return (
              <div key={step} className="relative">
                <div
                  className={`mb-3 flex size-9 items-center justify-center rounded-full border text-sm ${
                    completed
                      ? "border-[#b99562] bg-[#b99562] text-white"
                      : "border-[#d9cbb7] text-[#9b8b79]"
                  }`}
                >
                  {completed ? "✓" : index + 1}
                </div>

                <p
                  className={`text-xs font-semibold tracking-wide ${
                    completed ? "text-[#211a14]" : "text-[#918579]"
                  }`}
                >
                  {titleCase(step)}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-5 text-xs leading-6 text-[#71675c]">
        Current order status: {titleCase(status)}
      </p>
    </div>
  );
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const number = orderNumber.trim();

    if (!number) {
      setError(true);
      setMessage("Please enter your order number.");
      setOrder(null);
      return;
    }

    setLoading(true);
    setError(false);
    setMessage("");
    setOrder(null);

    try {
      const response = await fetch(
        `${API_BASE}/api/customer/orders/track/${encodeURIComponent(number)}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
        }
      );

      const result: ApiResponse = await response.json();

      if (!response.ok || result.status !== "success" || !result.data) {
        throw new Error(result.message || "Unable to find this order.");
      }

      setOrder(result.data);
      setMessage(result.message || "Order details fetched successfully.");
    } catch (err) {
      setError(true);

      setMessage(
        err instanceof Error
          ? err.message
          : "Unable to track your order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <InfoPageLayout
      eyebrow="YOUR ELARVYN ORDER"
      title="Track Your Order"
      description="Follow your jewellery order and stay informed about its journey."
    >
      <div className="mx-auto max-w-4xl">
        <div className="border border-[#ded4c7] bg-white/70 p-6 sm:p-10">
          <div className="text-center">
            <span className="text-4xl text-[#b99562]">◇</span>

            <h2 className="mt-4 font-serif text-3xl text-[#211a14]">
              Where is your order?
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#71675c]">
              Enter your order number to check your jewellery order details.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="orderNumber"
                className="mb-2 block text-xs font-semibold tracking-widest"
              >
                ORDER NUMBER
              </label>

              <input
                id="orderNumber"
                required
                maxLength={100}
                value={orderNumber}
                onChange={(event) => setOrderNumber(event.target.value)}
                placeholder="Example: ELA-20261201-XXXXXXXX"
                className="h-12 w-full border border-[#d9cbb7] bg-transparent px-4 text-sm outline-none focus:border-[#b99562]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#b99562] px-6 py-4 text-xs font-semibold tracking-widest text-[#17120e] transition hover:bg-[#a9824e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "FETCHING ORDER..." : "TRACK ORDER →"}
            </button>
          </form>

          {message && (
            <div
              role="status"
              className={`mt-5 border p-4 text-sm leading-6 ${
                error
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-green-200 bg-green-50 text-green-800"
              }`}
            >
              {message}
            </div>
          )}
        </div>

        {order && (
          <div className="mt-8 space-y-6">
            {/* Order overview */}
            <div className="border border-[#e5dbce] bg-white/70 p-5 sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row">
                <div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-[#9b7847]">
                    ORDER CONFIRMATION
                  </p>

                  <h2 className="mt-2 break-all font-serif text-2xl text-[#211a14]">
                    {order.order_number}
                  </h2>

                  <p className="mt-2 text-sm text-[#71675c]">
                    Placed on {formatDate(order.created_at)}
                  </p>
                </div>

                <div className="sm:text-right">
                  <span className="inline-block border border-[#b99562] px-4 py-2 text-xs font-semibold tracking-wider text-[#8b693c]">
                    {titleCase(order.status)}
                  </span>

                  <p className="mt-3 text-sm text-[#71675c]">
                    Payment: {titleCase(order.payment_status)}
                  </p>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <OrderTimeline status={order.status} />

            {/* Products */}
            <div className="border border-[#e5dbce] bg-white/70 p-5 sm:p-7">
              <h3 className="mb-6 font-serif text-2xl text-[#211a14]">
                Your Jewellery
              </h3>

              {order.items?.length ? (
                <div className="space-y-5">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 border-b border-[#eee6dc] pb-5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <h4 className="font-serif text-lg text-[#211a14]">
                          {item.product_name}
                        </h4>

                        <p className="mt-1 text-xs text-[#71675c]">
                          SKU: {item.sku}
                        </p>

                        <p className="mt-1 text-sm text-[#71675c]">
                          Quantity: {item.quantity}
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-sm text-[#71675c]">
                          {money(item.unit_price)} each
                        </p>

                        <p className="mt-1 font-semibold text-[#211a14]">
                          {money(item.line_total)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#71675c]">
                  No product information available.
                </p>
              )}
            </div>

            {/* Price summary */}
            <div className="border border-[#e5dbce] bg-white/70 p-5 sm:p-7">
              <h3 className="mb-5 font-serif text-2xl text-[#211a14]">
                Order Summary
              </h3>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#71675c]">Subtotal</span>
                  <span>{money(order.subtotal)}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-[#71675c]">
                    Discount
                    {order.coupon_code ? ` (${order.coupon_code})` : ""}
                  </span>
                  <span>- {money(order.discount_amount)}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-[#71675c]">Shipping</span>
                  <span>{money(order.shipping_amount)}</span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-[#71675c]">Tax</span>
                  <span>{money(order.tax_amount)}</span>
                </div>

                <div className="border-t border-[#ded4c7] pt-4">
                  <div className="flex justify-between gap-4 font-semibold text-[#211a14]">
                    <span>Grand Total</span>
                    <span className="text-lg">
                      {money(order.total_amount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment details */}
            <div className="border border-[#e5dbce] bg-white/70 p-5 sm:p-7">
              <h3 className="mb-4 font-serif text-2xl text-[#211a14]">
                Payment Information
              </h3>

              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs tracking-wider text-[#9b7847]">
                    PAYMENT METHOD
                  </p>
                  <p className="mt-2 font-medium">
                    {titleCase(order.payment_method)}
                  </p>
                </div>

                <div>
                  <p className="text-xs tracking-wider text-[#9b7847]">
                    PAYMENT STATUS
                  </p>
                  <p className="mt-2 font-medium">
                    {titleCase(order.payment_status)}
                  </p>
                </div>
              </div>
            </div>

            {/* Addresses */}
            <div className="grid gap-5 md:grid-cols-2">
              <AddressDetails
                title="SHIPPING ADDRESS"
                address={order.shipping_address}
              />

              <AddressDetails
                title="BILLING ADDRESS"
                address={order.billing_address}
              />
            </div>

            {/* Customer information */}
            <div className="border border-[#e5dbce] bg-white/70 p-5 sm:p-7">
              <h3 className="mb-4 font-serif text-2xl text-[#211a14]">
                Customer Information
              </h3>

              <div className="space-y-2 text-sm text-[#51483f]">
                <p>
                  <strong>Email:</strong>{" "}
                  {order.customer_email || "Not available"}
                </p>

                <p>
                  <strong>Phone:</strong>{" "}
                  {order.customer_phone || "Not available"}
                </p>
              </div>

              {order.notes && (
                <div className="mt-5 border-t border-[#eee6dc] pt-4">
                  <p className="text-xs font-semibold tracking-wider text-[#9b7847]">
                    ORDER NOTES
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#71675c]">
                    {order.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-[#71675c]">
          Already have an account?{" "}
          <Link
            href="/account/orders"
            className="text-[#9b7847] underline underline-offset-4"
          >
            View My Orders
          </Link>
        </p>
      </div>
    </InfoPageLayout>
  );
}

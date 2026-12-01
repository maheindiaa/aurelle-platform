"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AccountPageLayout from "@/app/account/AccountPageLayout";

type Order = {
  id: number | string;
  order_number?: string;
  total?: string | number;
  total_amount?: string | number;
  grand_total?: string | number;
  order_status?: string;
  status?: string;
  payment_method?: string;
  payment_status?: string;
  created_at?: string;
};

type ApiResponse = {
  status?: string;
  message?: string;
  data?: unknown;
  orders?: unknown;
};

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

const filters = [
  "All Orders",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function formatPrice(value: string | number | undefined) {
  const amount = Number(value ?? 0);

  if (!Number.isFinite(amount)) {
    return "₹0.00";
  }

  return amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function getOrderStatus(order: Order) {
  return (
    order.order_status ||
    order.status ||
    "processing"
  )
    .toLowerCase()
    .replaceAll("_", " ");
}

function getPaymentStatus(status?: string) {
  const value = (status || "pending").toLowerCase();

  if (value === "paid" || value === "approved") {
    return "Payment Verified";
  }

  if (value === "rejected") {
    return "Payment Rejected";
  }

  return "Payment Pending";
}

function matchesFilter(order: Order, filter: string) {
  if (filter === "All Orders") {
    return true;
  }

  const status = getOrderStatus(order);

  if (filter === "Processing") {
    return [
      "pending",
      "processing",
      "confirmed",
    ].includes(status);
  }

  if (filter === "Shipped") {
    return [
      "shipped",
      "in transit",
      "in_transit",
      "out for delivery",
    ].includes(status);
  }

  if (filter === "Delivered") {
    return status === "delivered";
  }

  if (filter === "Cancelled") {
    return [
      "cancelled",
      "canceled",
    ].includes(status);
  }

  return true;
}

/**
 * Extract order array from different API response structures.
 */
function extractOrders(result: ApiResponse): Order[] {
  let data: unknown = result.data ?? result.orders ?? [];

  // Handle nested response:
  // { data: { orders: [...] } }
  if (
    data &&
    typeof data === "object" &&
    !Array.isArray(data)
  ) {
    const nested = data as {
      orders?: unknown;
      data?: unknown;
    };

    data = nested.orders ?? nested.data ?? [];
  }

  // Handle direct array response
  if (Array.isArray(data)) {
    return data as Order[];
  }

  return [];
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeFilter, setActiveFilter] =
    useState("All Orders");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadOrders() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_BASE}/api/customer/orders`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
          }
        );

        const result =
          (await response.json()) as ApiResponse;

        console.log(
          "Customer Orders API Response:",
          result
        );

        if (!response.ok) {
          throw new Error(
            result.message ||
              `Unable to load orders. HTTP ${response.status}`
          );
        }

        if (result.status !== "success") {
          throw new Error(
            result.message ||
              "Unable to load your orders."
          );
        }

        const orderData = extractOrders(result);

        console.log(
          "Customer orders received:",
          orderData.length
        );

        if (isMounted) {
          setOrders(orderData);
        }
      } catch (err) {
        console.error(
          "Customer Orders Error:",
          err
        );

        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while loading orders."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) =>
        matchesFilter(order, activeFilter)
      ),
    [orders, activeFilter]
  );

  return (
    <AccountPageLayout
      title="My Orders"
      subtitle="Your purchases, order details and delivery updates."
    >
      {/* Order Filters */}
      <div className="mb-6 flex flex-wrap gap-3">
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setActiveFilter(filter)}
            className={`border px-4 py-2 text-[10px] uppercase tracking-widest transition ${
              activeFilter === filter
                ? "border-[#211b16] bg-[#211b16] text-[#f3e8d5]"
                : "border-[#ded7cb] bg-white text-[#70665b] hover:border-[#a17d4b] hover:text-[#a17d4b]"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <section className="border border-[#e5ded2] bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl text-[#211b16]">
            Loading your orders...
          </p>

          <p className="mt-3 text-sm text-[#70665b]">
            Please wait while we retrieve your order history.
          </p>
        </section>
      )}

      {/* API Error */}
      {!loading && error && (
        <section className="border border-red-200 bg-white px-6 py-12 text-center">
          <h2 className="font-serif text-2xl text-[#211b16]">
            Orders could not be loaded
          </h2>

          <p className="mt-3 text-sm leading-6 text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 bg-[#211b16] px-7 py-3 text-[10px] uppercase tracking-widest text-[#f3e8d5] transition hover:bg-[#a17d4b]"
          >
            Try Again
          </button>
        </section>
      )}

      {/* Empty Orders */}
      {!loading &&
        !error &&
        filteredOrders.length === 0 && (
          <section className="border border-[#e5ded2] bg-white px-6 py-16 text-center shadow-sm sm:py-20">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#dfd2bd] font-serif text-4xl text-[#b18b57]">
              ♡
            </div>

            <p className="mt-7 text-[10px] uppercase tracking-[0.3em] text-[#a17d4b]">
              {orders.length === 0
                ? "YOUR COLLECTION BEGINS HERE"
                : "NO MATCHING ORDERS"}
            </p>

            <h2 className="mt-3 font-serif text-3xl text-[#211b16]">
              {orders.length === 0
                ? "No orders yet"
                : `No ${activeFilter.toLowerCase()} orders`}
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#70665b]">
              {orders.length === 0
                ? "Your jewellery journey is waiting to begin. Discover timeless pieces crafted to become part of your story."
                : "There are no orders matching this status. Try another order filter."}
            </p>

            {orders.length === 0 && (
              <Link
                href="/products"
                className="mt-8 inline-block bg-[#211b16] px-8 py-4 text-[10px] uppercase tracking-[0.2em] text-[#f3e8d5] transition hover:bg-[#a17d4b]"
              >
                Explore Jewellery
              </Link>
            )}
          </section>
        )}

      {/* Orders List */}
      {!loading &&
        !error &&
        filteredOrders.length > 0 && (
          <div className="space-y-5">
            {filteredOrders.map((order) => {
              const amount =
                order.total ??
                order.total_amount ??
                order.grand_total;

              return (
                <article
                  key={order.id}
                  className="border border-[#e5ded2] bg-white p-5 shadow-sm sm:p-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eee7dc] pb-5">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#a17d4b]">
                        Order Number
                      </p>

                      <h2 className="mt-2 break-all font-serif text-lg text-[#211b16]">
                        {order.order_number ||
                          `Order #${order.id}`}
                      </h2>

                      {order.created_at && (
                        <p className="mt-2 text-xs text-[#81776b]">
                          {new Date(
                            order.created_at
                          ).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "long",
                              year: "numeric",
                            }
                          )}
                        </p>
                      )}
                    </div>

                    <span className="border border-[#dfd2bd] bg-[#faf7f1] px-3 py-2 text-[10px] uppercase tracking-widest text-[#8d6b3e]">
                      {getOrderStatus(order)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 py-5 sm:grid-cols-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-[#81776b]">
                        Order Total
                      </p>

                      <p className="mt-2 font-serif text-xl text-[#211b16]">
                        {formatPrice(amount)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-[#81776b]">
                        Payment Method
                      </p>

                      <p className="mt-2 text-sm uppercase text-[#211b16]">
                        {order.payment_method || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-[#81776b]">
                        Payment Status
                      </p>

                      <p className="mt-2 text-sm text-[#8d6b3e]">
                        {getPaymentStatus(
                          order.payment_status
                        )}
                      </p>
                    </div>
                  </div>

                  {order.payment_method?.toLowerCase() ===
                    "upi" &&
                    order.payment_status?.toLowerCase() !==
                      "paid" && (
                      <div className="border border-[#e7d9c4] bg-[#faf7f1] p-4 text-xs leading-6 text-[#70665b]">
                        Your UPI payment is awaiting
                        admin verification. Payment
                        status will update after
                        verification.
                      </div>
                    )}
                </article>
              );
            })}
          </div>
        )}

      <p className="mt-8 text-center text-xs tracking-wide text-[#81776b]">
        Every piece tells a story.
      </p>
    </AccountPageLayout>
  );
}

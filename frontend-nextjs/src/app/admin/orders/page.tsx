"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

type OrderItem = {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  sku: string | null;
  quantity: number;
  unit_price: string | number;
  line_total: string | number;
};

type Order = {
  id: number;
  store_id: number;
  customer_id: number | null;
  customer_email: string | null;
  customer_phone: string | null;
  order_number: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: string | null;
  subtotal: string | number;
  discount_amount: string | number;
  shipping_amount: string | number;
  tax_amount: string | number;
  total_amount: string | number;
  shipping_address: string | null;
  billing_address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
};

type CsrfData = {
  name: string;
  hash: string;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

const currency = (value: string | number | null | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const dateFormat = (value: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusStyle = (status: string) => {
  switch (status) {
    case "confirmed":
    case "paid":
      return "bg-[#edf4ed] text-[#4c7659]";

    case "processing":
    case "pending":
      return "bg-[#f5f0e5] text-[#a17d43]";

    case "shipped":
      return "bg-[#edf1f7] text-[#58749b]";

    case "delivered":
      return "bg-[#eaf3ed] text-[#39734e]";

    case "cancelled":
    case "failed":
    case "refunded":
      return "bg-[#f8eded] text-[#b05252]";

    default:
      return "bg-[#f1eeee] text-[#77716b]";
  }
};

const formatAddress = (address: string | null) => {
  if (!address) return "Address not available";

  try {
    const parsed = JSON.parse(address);

    if (typeof parsed === "string") return parsed;

    if (typeof parsed === "object" && parsed !== null) {
      return Object.values(parsed)
        .filter(Boolean)
        .join(", ");
    }
  } catch {
    // Address may already be plain text.
  }

  return address;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [newStatus, setNewStatus] = useState<OrderStatus>("pending");
  const [newPaymentStatus, setNewPaymentStatus] =
    useState<PaymentStatus>("pending");

  const [saving, setSaving] = useState(false);

  // LOAD ORDERS
  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/orders`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to load orders.");
      }

      setOrders(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // LOAD ORDER DETAILS
  const openOrder = async (order: Order) => {
    setSelectedOrder(order);
    setDetailLoading(true);
    setEditingOrderId(null);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/orders/${order.id}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to load order details.");
      }

      setSelectedOrder(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load order details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  // UPDATE ORDER STATUS
  const updateOrderStatus = async () => {
    if (!selectedOrder) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      // Get fresh CSRF token
      const csrfResponse = await fetch(`${API_URL}/api/admin/csrf`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!csrfResponse.ok) {
        throw new Error("Unable to get security token.");
      }

      const csrfResult = await csrfResponse.json();
      const token: CsrfData = csrfResult.csrf;

      if (!token?.hash) {
        throw new Error("Security token is missing.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/orders/${selectedOrder.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": token.hash,
          },
          body: JSON.stringify({
            status: newStatus,
            payment_status: newPaymentStatus,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        const validationErrors = result.errors
          ? Object.values(result.errors).join(" ")
          : "";

        throw new Error(
          validationErrors || result.message || "Unable to update order."
        );
      }

      setMessage("Order updated successfully.");

      setSelectedOrder((current) =>
        current
          ? {
              ...current,
              status: newStatus,
              payment_status: newPaymentStatus,
            }
          : current
      );

      setOrders((current) =>
        current.map((order) =>
          order.id === selectedOrder.id
            ? {
                ...order,
                status: newStatus,
                payment_status: newPaymentStatus,
              }
            : order
        )
      );

      setEditingOrderId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Order update failed."
      );
    } finally {
      setSaving(false);
    }
  };

  // FILTER ORDERS
  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !term ||
        (order.order_number || "").toLowerCase().includes(term) ||
        (order.customer_email || "").toLowerCase().includes(term) ||
        (order.customer_phone || "").toLowerCase().includes(term) ||
        String(order.id).includes(term);

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      const matchesPayment =
        paymentFilter === "all" ||
        order.payment_status === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  // SUMMARY
  const totalRevenue = orders
    .filter((order) => order.payment_status === "paid")
    .reduce((sum, order) => sum + Number(order.total_amount || 0), 0);

  const pendingCount = orders.filter(
    (order) => order.status === "pending"
  ).length;

  const deliveredCount = orders.filter(
    (order) => order.status === "delivered"
  ).length;

  const cancelledCount = orders.filter(
    (order) => order.status === "cancelled"
  ).length;

  return (
    <div className="min-h-screen bg-[#f7f5f0] px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
      <div className="mx-auto max-w-[1500px]">

        {/* HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a17d43]">
              ELARVYN · SALES MANAGEMENT
            </p>

            <h1 className="font-serif text-3xl text-[#29251f] sm:text-4xl">
              Orders
            </h1>

            <p className="mt-2 text-sm text-[#89847b]">
              Manage customer orders, payments and fulfilment.
            </p>
          </div>

          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 border border-[#b08a4a] bg-[#b08a4a] px-6 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:border-[#29251f] hover:bg-[#29251f] disabled:opacity-50"
          >
            ↻ Refresh Orders
          </button>
        </div>

        {/* SUMMARY CARDS */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Orders",
              value: orders.length,
              icon: "▱",
            },
            {
              label: "Paid Revenue",
              value: currency(totalRevenue),
              icon: "₹",
            },
            {
              label: "Pending Orders",
              value: pendingCount,
              icon: "◷",
            },
            {
              label: "Delivered Orders",
              value: deliveredCount,
              icon: "✓",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="border border-[#e9e4da] bg-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#928b7f]">
                  {item.label}
                </p>

                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f6f1e7] text-lg text-[#a17d43]">
                  {item.icon}
                </span>
              </div>

              <p className="mt-4 font-serif text-2xl text-[#29251f] sm:text-3xl">
                {loading ? "—" : item.value}
              </p>
            </div>
          ))}
        </div>

        {/* ORDER TABLE */}
        <div className="border border-[#e9e4da] bg-white">

          <div className="flex flex-col gap-4 border-b border-[#eee9df] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-serif text-xl text-[#29251f]">
                All Orders
              </h2>

              <p className="mt-1 text-xs text-[#928b7f]">
                {filteredOrders.length} orders found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, email, phone..."
                className="w-full border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm outline-none transition focus:border-[#a17d43] sm:w-64"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm outline-none focus:border-[#a17d43]"
              >
                <option value="all">All Order Status</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>

              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm outline-none focus:border-[#a17d43]"
              >
                <option value="all">All Payments</option>
                {PAYMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {message && (
            <div className="m-5 border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div className="m-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{error}</p>
              <button
                type="button"
                onClick={loadOrders}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#eee9df] bg-[#faf9f6]">
                  {[
                    "Order",
                    "Customer",
                    "Date",
                    "Amount",
                    "Payment",
                    "Order Status",
                    "Action",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#928b7f]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-16 text-center text-sm text-[#928b7f]"
                    >
                      Loading orders...
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <p className="font-serif text-xl text-[#29251f]">
                        No orders found
                      </p>
                      <p className="mt-2 text-sm text-[#928b7f]">
                        Orders will appear here when customers place them.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-[#f0ede7] transition hover:bg-[#fcfbf8]"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[#29251f]">
                          {order.order_number || `#${order.id}`}
                        </p>
                        <p className="mt-1 text-[10px] text-[#928b7f]">
                          ID: {order.id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="max-w-[220px] truncate text-xs font-medium text-[#29251f]">
                          {order.customer_email || "Email unavailable"}
                        </p>
                        <p className="mt-1 text-xs text-[#928b7f]">
                          {order.customer_phone || "Phone unavailable"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-xs text-[#625d54]">
                        {dateFormat(order.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[#29251f]">
                          {currency(order.total_amount)}
                        </p>
                        <p className="mt-1 text-[10px] text-[#928b7f]">
                          {order.payment_method || "Payment method —"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${statusStyle(
                            order.payment_status
                          )}`}
                        >
                          {order.payment_status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${statusStyle(
                            order.status
                          )}`}
                        >
                          {order.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => openOrder(order)}
                          className="text-xs font-semibold uppercase tracking-wider text-[#a17d43] hover:text-[#29251f]"
                        >
                          View Details →
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-[#eee9df] px-5 py-4 text-xs text-[#928b7f] sm:flex-row">
            <span>
              Showing {filteredOrders.length} of {orders.length} orders
              {cancelledCount > 0 && ` · ${cancelledCount} cancelled`}
            </span>

            <button
              type="button"
              onClick={loadOrders}
              className="font-semibold uppercase tracking-wider text-[#a17d43] hover:text-[#29251f]"
            >
              ↻ Refresh
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-[10px] uppercase tracking-[0.2em] text-[#aaa398]">
          ELARVYN · Fine Jewellery House
        </p>
      </div>

      {/* ORDER DETAILS DRAWER */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedOrder(null);
              setEditingOrderId(null);
            }
          }}
        >
          <div className="flex h-full w-full max-w-[650px] flex-col overflow-hidden bg-[#f7f5f0] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e9e4da] bg-white px-5 py-5 sm:px-7">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a17d43]">
                  ELARVYN · ORDER DETAILS
                </p>
                <h2 className="mt-1 font-serif text-2xl text-[#29251f]">
                  {selectedOrder.order_number || `#${selectedOrder.id}`}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedOrder(null);
                  setEditingOrderId(null);
                }}
                className="flex h-10 w-10 items-center justify-center border border-[#e9e4da] bg-[#faf9f6] text-xl text-[#625d54] hover:bg-[#f0ede7]"
                aria-label="Close order details"
              >
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-7">
              {detailLoading ? (
                <p className="py-16 text-center text-sm text-[#928b7f]">
                  Loading order details...
                </p>
              ) : (
                <div className="space-y-5">

                  {/* ORDER STATUS */}
                  <div className="border border-[#e9e4da] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#928b7f]">
                          Order Status
                        </p>
                        <span
                          className={`mt-2 inline-flex px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${statusStyle(
                            selectedOrder.status
                          )}`}
                        >
                          {selectedOrder.status}
                        </span>
                      </div>

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#928b7f]">
                          Payment Status
                        </p>
                        <span
                          className={`mt-2 inline-flex px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${statusStyle(
                            selectedOrder.payment_status
                          )}`}
                        >
                          {selectedOrder.payment_status}
                        </span>
                      </div>
                    </div>

                    <p className="mt-4 text-xs text-[#928b7f]">
                      Placed on {dateFormat(selectedOrder.created_at)}
                    </p>
                  </div>

                  {/* CUSTOMER */}
                  <div className="border border-[#e9e4da] bg-white p-5">
                    <h3 className="font-serif text-lg text-[#29251f]">
                      Customer Information
                    </h3>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#928b7f]">
                          Customer ID
                        </p>
                        <p className="mt-1 text-sm text-[#29251f]">
                          {selectedOrder.customer_id ?? "Guest"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#928b7f]">
                          Email
                        </p>
                        <p className="mt-1 break-all text-sm text-[#29251f]">
                          {selectedOrder.customer_email || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#928b7f]">
                          Phone
                        </p>
                        <p className="mt-1 text-sm text-[#29251f]">
                          {selectedOrder.customer_phone || "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#928b7f]">
                          Payment Method
                        </p>
                        <p className="mt-1 text-sm capitalize text-[#29251f]">
                          {selectedOrder.payment_method || "—"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* ITEMS */}
                  <div className="border border-[#e9e4da] bg-white p-5">
                    <h3 className="font-serif text-lg text-[#29251f]">
                      Ordered Products
                    </h3>

                    <div className="mt-4 divide-y divide-[#f0ede7]">
                      {(selectedOrder.items || []).length === 0 ? (
                        <p className="py-6 text-center text-sm text-[#928b7f]">
                          No order items available.
                        </p>
                      ) : (
                        selectedOrder.items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-4 py-4"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#29251f]">
                                {item.product_name}
                              </p>
                              <p className="mt-1 text-xs text-[#928b7f]">
                                SKU: {item.sku || "—"}
                              </p>
                              <p className="mt-1 text-xs text-[#928b7f]">
                                Qty: {item.quantity} × {currency(item.unit_price)}
                              </p>
                            </div>

                            <p className="shrink-0 text-sm font-semibold text-[#29251f]">
                              {currency(item.line_total)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* AMOUNT SUMMARY */}
                  <div className="border border-[#e9e4da] bg-white p-5">
                    <h3 className="font-serif text-lg text-[#29251f]">
                      Payment Summary
                    </h3>

                    <div className="mt-4 space-y-3 text-sm">
                      <div className="flex justify-between gap-4 text-[#625d54]">
                        <span>Subtotal</span>
                        <span>{currency(selectedOrder.subtotal)}</span>
                      </div>

                      <div className="flex justify-between gap-4 text-[#625d54]">
                        <span>Discount</span>
                        <span>- {currency(selectedOrder.discount_amount)}</span>
                      </div>

                      <div className="flex justify-between gap-4 text-[#625d54]">
                        <span>Shipping</span>
                        <span>{currency(selectedOrder.shipping_amount)}</span>
                      </div>

                      <div className="flex justify-between gap-4 text-[#625d54]">
                        <span>Tax</span>
                        <span>{currency(selectedOrder.tax_amount)}</span>
                      </div>

                      <div className="flex justify-between gap-4 border-t border-[#eee9df] pt-4 font-semibold text-[#29251f]">
                        <span>Total Amount</span>
                        <span className="font-serif text-xl">
                          {currency(selectedOrder.total_amount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ADDRESSES */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="border border-[#e9e4da] bg-white p-5">
                      <h3 className="font-serif text-base text-[#29251f]">
                        Shipping Address
                      </h3>
                      <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#625d54]">
                        {formatAddress(selectedOrder.shipping_address)}
                      </p>
                    </div>

                    <div className="border border-[#e9e4da] bg-white p-5">
                      <h3 className="font-serif text-base text-[#29251f]">
                        Billing Address
                      </h3>
                      <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#625d54]">
                        {formatAddress(selectedOrder.billing_address)}
                      </p>
                    </div>
                  </div>

                  {selectedOrder.notes && (
                    <div className="border border-[#e9e4da] bg-white p-5">
                      <h3 className="font-serif text-base text-[#29251f]">
                        Order Notes
                      </h3>
                      <p className="mt-3 whitespace-pre-wrap text-sm text-[#625d54]">
                        {selectedOrder.notes}
                      </p>
                    </div>
                  )}

                  {/* UPDATE STATUS */}
                  <div className="border border-[#e9e4da] bg-white p-5">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-serif text-lg text-[#29251f]">
                        Update Order
                      </h3>

                      {editingOrderId !== selectedOrder.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewStatus(selectedOrder.status);
                            setNewPaymentStatus(selectedOrder.payment_status);
                            setEditingOrderId(selectedOrder.id);
                          }}
                          className="text-xs font-semibold uppercase tracking-wider text-[#a17d43] hover:text-[#29251f]"
                        >
                          Edit Status →
                        </button>
                      )}
                    </div>

                    {editingOrderId === selectedOrder.id && (
                      <div className="mt-5 space-y-4">
                        <div>
                          <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-[#928b7f]">
                            Order Status
                          </label>

                          <select
                            value={newStatus}
                            onChange={(e) =>
                              setNewStatus(e.target.value as OrderStatus)
                            }
                            className="w-full border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm outline-none focus:border-[#a17d43]"
                          >
                            {ORDER_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-[#928b7f]">
                            Payment Status
                          </label>

                          <select
                            value={newPaymentStatus}
                            onChange={(e) =>
                              setNewPaymentStatus(
                                e.target.value as PaymentStatus
                              )
                            }
                            className="w-full border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm outline-none focus:border-[#a17d43]"
                          >
                            {PAYMENT_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-wrap gap-3 pt-2">
                          <button
                            type="button"
                            onClick={updateOrderStatus}
                            disabled={saving}
                            className="bg-[#b08a4a] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#29251f] disabled:opacity-50"
                          >
                            {saving ? "Saving..." : "Save Changes"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingOrderId(null)}
                            disabled={saving}
                            className="border border-[#e5e0d6] bg-white px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#625d54] hover:bg-[#f7f5f0]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

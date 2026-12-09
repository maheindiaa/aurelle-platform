"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  formatDateTime,
  formatINR,
  storeAdminFetch,
} from "@/lib/store-admin/api";

type OrderItem = {
  id: number;
  product_name: string;
  sku?: string | null;
  quantity: number;
  unit_price: number | string;
  line_total: number | string;
};

type OrderDetail = {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method?: string | null;
  subtotal: number | string;
  discount_amount: number | string;
  coupon_code?: string | null;
  shipping_amount: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  shipping_address?: string | null;
  billing_address?: string | null;
  notes?: string | null;
  created_at: string;
  items: OrderItem[];
};

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function formatAddress(raw?: string | null): string {
  if (!raw) return "—";
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "string") return parsed;
    if (parsed && typeof parsed === "object") {
      return Object.values(parsed).filter(Boolean).join(", ");
    }
  } catch {
    // Plain text
  }
  return raw;
}

export default function StoreAdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [statusValue, setStatusValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await storeAdminFetch<{ data: OrderDetail }>(
        `/api/store-admin/orders/${id}`
      );
      setOrder(res.data);
      setStatusValue(res.data.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order not found.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handleStatusUpdate() {
    if (!order) return;
    setError("");
    setNotice("");
    setUpdating(true);
    try {
      await storeAdminFetch(`/api/store-admin/orders/${order.id}/status`, {
        method: "PATCH",
        requireCsrf: true,
        body: JSON.stringify({ status: statusValue }),
      });
      setNotice(`Order status updated to "${statusValue}".`);
      await loadOrder();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-xs tracking-widest text-[#8a7c6b]">
        LOADING ORDER DETAILS...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-8">
        <p className="text-sm text-red-700">{error || "Order not found."}</p>
        <Link
          href="/store-admin/orders"
          className="mt-4 inline-block border border-[#d8cfc1] bg-white px-4 py-2 text-xs"
        >
          ← Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            ORDER DETAILS
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">
            {order.order_number}
          </h1>
          <p className="mt-1 text-xs text-[#7a6d5f]">
            Placed on {formatDateTime(order.created_at)}
          </p>
        </div>

        <Link
          href="/store-admin/orders"
          className="border border-[#d8cfc1] bg-white px-4 py-2 text-xs text-[#514638]"
        >
          ← Back to Orders
        </Link>
      </div>

      {error && (
        <div className="mb-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-5 border border-[#c9a875] bg-[#fbf7ef] px-4 py-3 text-sm text-[#4f3b22]">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="border border-[#e4dbce] bg-white p-6">
            <h2 className="font-serif text-xl text-[#241b14]">Jewellery Items</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#e4dbce] text-[10px] tracking-[0.14em] text-[#817568]">
                  <tr>
                    <th className="py-2.5 pr-3">ITEM</th>
                    <th className="py-2.5 pr-3">SKU</th>
                    <th className="py-2.5 pr-3">QTY</th>
                    <th className="py-2.5 pr-3">UNIT PRICE</th>
                    <th className="py-2.5 text-right">LINE TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee7dd]">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-3 font-medium text-[#241b14]">
                        {item.product_name}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-[#6e6255]">
                        {item.sku || "—"}
                      </td>
                      <td className="py-3 pr-3">{item.quantity}</td>
                      <td className="py-3 pr-3">{formatINR(item.unit_price)}</td>
                      <td className="py-3 text-right font-medium">
                        {formatINR(item.line_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 space-y-1.5 border-t border-[#eee7dd] pt-4 text-xs">
              <div className="flex justify-between text-[#6e6255]">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6e6255]">
                <span>Discount {order.coupon_code ? `(${order.coupon_code})` : ""}</span>
                <span>-{formatINR(order.discount_amount)}</span>
              </div>
              <div className="flex justify-between text-[#6e6255]">
                <span>Shipping</span>
                <span>{formatINR(order.shipping_amount)}</span>
              </div>
              <div className="flex justify-between text-[#6e6255]">
                <span>Tax</span>
                <span>{formatINR(order.tax_amount)}</span>
              </div>
              <div className="flex justify-between border-t border-[#eee7dd] pt-2 text-base font-semibold text-[#241b14]">
                <span>Total Amount</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </section>

          <section className="border border-[#e4dbce] bg-white p-6">
            <h2 className="font-serif text-xl text-[#241b14]">
              Shipping & Customer Details
            </h2>
            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#8a7c6b]">
                  CUSTOMER
                </p>
                <p className="mt-1 font-medium text-[#241b14]">
                  {order.customer_name || "Guest"}
                </p>
                <p className="text-xs text-[#6e6255]">{order.customer_email || "—"}</p>
                <p className="text-xs text-[#6e6255]">{order.customer_phone || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#8a7c6b]">
                  SHIPPING ADDRESS
                </p>
                <p className="mt-1 text-xs leading-5 text-[#3a3026]">
                  {formatAddress(order.shipping_address)}
                </p>
              </div>
            </div>
            {order.notes && (
              <div className="mt-4 border-t border-[#eee7dd] pt-3 text-xs text-[#6e6255]">
                <strong>Order Notes:</strong> {order.notes}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="border border-[#e4dbce] bg-white p-6">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
              FULFILLMENT STATUS
            </p>
            <h2 className="mt-1 font-serif text-xl text-[#241b14]">Update Order Status</h2>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[#6e6255]">Order Status</label>
                <select
                  value={statusValue}
                  onChange={(e) => setStatusValue(e.target.value)}
                  className="w-full border border-[#e4dbce] bg-white px-3 py-2.5 text-sm capitalize"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={updating}
                onClick={handleStatusUpdate}
                className="w-full bg-[#17120e] py-3 text-xs font-semibold tracking-widest text-[#e7d1a9] hover:bg-[#2a2018] disabled:opacity-50"
              >
                {updating ? "UPDATING..." : "SAVE ORDER STATUS"}
              </button>
            </div>
          </section>

          <section className="border border-[#e4dbce] bg-white p-6">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
              PAYMENT SUMMARY
            </p>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#8a7c6b]">Method</dt>
                <dd className="uppercase text-[#241b14]">
                  {order.payment_method || "—"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8a7c6b]">Payment Status</dt>
                <dd className="capitalize font-semibold text-[#241b14]">
                  {order.payment_status}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-4 text-[#8a7c6b]">
              Payment verification and refunds are governed by Master Admin finance controls.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

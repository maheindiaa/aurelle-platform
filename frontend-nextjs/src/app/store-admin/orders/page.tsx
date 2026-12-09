"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  formatDateTime,
  formatINR,
  storeAdminFetch,
} from "@/lib/store-admin/api";

type Order = {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email?: string | null;
  customer_phone?: string | null;
  status: string;
  payment_status: string;
  payment_method?: string | null;
  total_amount: number | string;
  created_at: string;
};

export default function StoreAdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (paymentFilter) params.set("payment_status", paymentFilter);

      const res = await storeAdminFetch<{ data: Order[] }>(
        `/api/store-admin/orders?${params.toString()}`
      );
      setOrders(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, paymentFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7">
        <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
          SALES & FULFILLMENT
        </p>
        <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Store Orders</h1>
        <p className="mt-1 text-sm text-[#7a6d5f]">
          View and manage order fulfillment statuses strictly for your assigned store.
        </p>
      </div>

      <div className="mb-6 grid gap-3 border border-[#e4dbce] bg-white p-4 sm:grid-cols-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, customer name, email, or phone..."
          className="border border-[#e4dbce] px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        >
          <option value="">All Order Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        >
          <option value="">All Payment Statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {error && (
        <div className="mb-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING ORDERS...
        </div>
      ) : orders.length === 0 ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-sm text-[#8a7c6b]">
          No store orders match the current filters.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">ORDER #</th>
                <th className="px-4 py-3">CUSTOMER</th>
                <th className="px-4 py-3">DATE</th>
                <th className="px-4 py-3">ORDER STATUS</th>
                <th className="px-4 py-3">PAYMENT</th>
                <th className="px-4 py-3 text-right">TOTAL</th>
                <th className="px-4 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-[#fcfaf6]">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#241b14]">
                    {o.order_number}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#241b14]">{o.customer_name}</p>
                    <p className="text-xs text-[#8a7c6b]">
                      {o.customer_email || o.customer_phone || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6e6255]">
                    {formatDateTime(o.created_at)}
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">
                    <span className="border border-[#e4dbce] bg-[#faf7f2] px-2.5 py-0.5 font-medium">
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">
                    <span
                      className={`px-2 py-0.5 font-medium ${
                        o.payment_status === "paid"
                          ? "bg-green-50 text-green-700"
                          : o.payment_status === "failed"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {o.payment_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-[#241b14]">
                    {formatINR(o.total_amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/store-admin/orders/${o.id}`}
                      className="border border-[#d8cfc1] px-3 py-1.5 text-xs font-medium text-[#3b2f24] hover:border-[#a18455]"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  formatDateTime,
  formatINR,
  storeAdminFetch,
  type StoreInfo,
} from "@/lib/store-admin/api";

type DashboardResponse = {
  filters: { range: string; from: string; to: string };
  store: StoreInfo;
  data: {
    summary: {
      total_products: number;
      active_products: number;
      low_stock_products: number;
      out_of_stock_products: number;
      total_orders: number;
      pending_orders: number;
      processing_orders: number;
      completed_orders: number;
      cancelled_orders: number;
      total_sales: number;
      today_sales: number;
      monthly_sales: number;
    };
    daily_sales: { sale_date: string; orders: number; revenue: number | string }[];
    order_statuses: { status: string; total: number | string }[];
    recent_orders: {
      id: number;
      order_number: string;
      status: string;
      payment_status: string;
      total_amount: number | string;
      created_at: string;
      customer_name: string;
    }[];
    inventory_alerts: {
      id: number;
      name: string;
      sku: string;
      category?: string | null;
      stock: number;
      status: string;
      price: number | string;
    }[];
    recent_activities: {
      id: number;
      action: string;
      description: string;
      created_at: string;
      actor_name?: string | null;
      actor_user_id?: string | null;
    }[];
  };
};

const RANGE_OPTIONS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last_7_days", label: "Last 7 Days" },
  { id: "last_30_days", label: "Last 30 Days" },
  { id: "this_month", label: "This Month" },
  { id: "custom", label: "Custom Range" },
];

export default function StoreAdminDashboardPage() {
  const [range, setRange] = useState("last_30_days");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(
    async (selectedRange: string, fromDate?: string, toDate?: string) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ range: selectedRange });
        if (selectedRange === "custom" && fromDate && toDate) {
          params.set("from", fromDate);
          params.set("to", toDate);
        }
        const res = await storeAdminFetch<DashboardResponse>(
          `/api/store-admin/dashboard?${params.toString()}`
        );
        setDashboard(res);
        if (!customFrom && res.filters?.from) setCustomFrom(res.filters.from);
        if (!customTo && res.filters?.to) setCustomTo(res.filters.to);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load dashboard.");
      } finally {
        setLoading(false);
      }
    },
    [customFrom, customTo]
  );

  useEffect(() => {
    loadDashboard("last_30_days");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleRangeSelect(nextRange: string) {
    setRange(nextRange);
    if (nextRange !== "custom") {
      loadDashboard(nextRange);
    }
  }

  const summary = dashboard?.data.summary;
  const dailySales = dashboard?.data.daily_sales || [];
  const maxRevenue = Math.max(1, ...dailySales.map((d) => Number(d.revenue || 0)));

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      {/* HEADER + DATE FILTERS */}
      <div className="mb-8 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.28em] text-[#a18455]">
            BOUTIQUE OPERATIONS OVERVIEW
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14] sm:text-4xl">
            {dashboard?.store.name || "Store"} Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-[#7a6d5f]">
            Real-time jewellery catalogue, inventory, order, and revenue metrics for your assigned store.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:items-end">
          <div className="flex flex-wrap gap-1.5">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleRangeSelect(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium transition ${
                  range === opt.id
                    ? "bg-[#17120e] text-[#e7d1a9]"
                    : "border border-[#dfd5c5] bg-white text-[#5a4d3f] hover:border-[#c9a875]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {range === "custom" && (
            <div className="flex flex-wrap items-center gap-2 border border-[#dfd5c5] bg-white p-2">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="border border-[#e6ddd0] px-2.5 py-1 text-xs"
              />
              <span className="text-xs text-[#8a7c6b]">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="border border-[#e6ddd0] px-2.5 py-1 text-xs"
              />
              <button
                type="button"
                onClick={() => loadDashboard("custom", customFrom, customTo)}
                className="bg-[#c9a875] px-3 py-1 text-xs font-semibold text-[#17120e]"
              >
                Apply
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading && !dashboard ? (
        <div className="border border-[#e6ddd0] bg-white p-12 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING STORE ANALYTICS...
        </div>
      ) : summary ? (
        <>
          {/* REVENUE & ORDER KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="border border-[#e4dbce] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8a7c6b]">
                PERIOD SALES
              </p>
              <p className="mt-3 font-serif text-3xl text-[#241b14]">
                {formatINR(summary.total_sales)}
              </p>
              <p className="mt-1.5 text-xs text-[#8a7c6b]">
                {dashboard?.filters.from} → {dashboard?.filters.to}
              </p>
            </div>

            <div className="border border-[#e4dbce] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8a7c6b]">
                TODAY&apos;S SALES
              </p>
              <p className="mt-3 font-serif text-3xl text-[#241b14]">
                {formatINR(summary.today_sales)}
              </p>
              <p className="mt-1.5 text-xs text-[#8a7c6b]">
                Monthly Sales: {formatINR(summary.monthly_sales)}
              </p>
            </div>

            <div className="border border-[#e4dbce] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8a7c6b]">
                TOTAL ORDERS
              </p>
              <p className="mt-3 font-serif text-3xl text-[#241b14]">
                {summary.total_orders}
              </p>
              <p className="mt-1.5 text-xs text-[#6f6254]">
                Pending {summary.pending_orders} · Processing {summary.processing_orders} · Completed {summary.completed_orders}
              </p>
            </div>

            <div className="border border-[#e4dbce] bg-white p-5">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8a7c6b]">
                CATALOGUE & STOCK
              </p>
              <p className="mt-3 font-serif text-3xl text-[#241b14]">
                {summary.total_products}{" "}
                <span className="text-sm font-sans text-[#7a6d5f]">
                  ({summary.active_products} active)
                </span>
              </p>
              <p className="mt-1.5 text-xs text-[#9c4c4c]">
                Low Stock: {summary.low_stock_products} · Out of Stock: {summary.out_of_stock_products}
              </p>
            </div>
          </div>

          {/* SECONDARY ORDER STATUS STRIP */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: "Total Orders", val: summary.total_orders },
              { label: "Pending", val: summary.pending_orders },
              { label: "Processing", val: summary.processing_orders },
              { label: "Completed", val: summary.completed_orders },
              { label: "Cancelled", val: summary.cancelled_orders },
            ].map((item) => (
              <div
                key={item.label}
                className="border border-[#e6ddd0] bg-[#fbfaf7] px-4 py-3"
              >
                <p className="text-[11px] text-[#857767]">{item.label}</p>
                <p className="mt-1 font-serif text-xl text-[#241b14]">{item.val}</p>
              </div>
            ))}
          </div>

          {/* SALES CHART + ORDER STATUS BREAKDOWN */}
          <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <section className="border border-[#e4dbce] bg-white p-6 xl:col-span-2">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
                    REVENUE TREND
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#241b14]">
                    Daily Store Sales
                  </h2>
                </div>
                <Link
                  href="/store-admin/reports/sales"
                  className="text-xs font-medium text-[#8e6d3d] hover:underline"
                >
                  Full Sales Report →
                </Link>
              </div>

              {dailySales.length === 0 ? (
                <div className="border border-dashed border-[#e4dbce] py-14 text-center text-sm text-[#8a7c6b]">
                  No paid sales recorded in this date range.
                </div>
              ) : (
                <div className="flex h-52 items-end gap-2 border-b border-[#e6ddd0] pb-2 sm:gap-4">
                  {dailySales.map((item) => {
                    const rev = Number(item.revenue || 0);
                    const pct = Math.max(4, (rev / maxRevenue) * 100);
                    return (
                      <div
                        key={item.sale_date}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <span className="max-w-full truncate text-[11px] text-[#7a6d5f]">
                          {rev > 0 ? formatINR(rev) : ""}
                        </span>
                        <div
                          className="w-full max-w-10 bg-[#c9a875] transition-colors hover:bg-[#9c7747]"
                          style={{ height: `${pct}%` }}
                          title={`${item.sale_date}: ${formatINR(rev)} (${item.orders} orders)`}
                        />
                        <span className="text-[11px] text-[#8a7c6b]">
                          {item.sale_date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* STORE INFO & ORDER STATUS */}
            <section className="space-y-6">
              <div className="border border-[#e4dbce] bg-white p-6">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
                  ASSIGNED BOUTIQUE
                </p>
                <h2 className="mt-1 font-serif text-2xl text-[#241b14]">
                  {dashboard?.store.name}
                </h2>
                <dl className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between border-b border-[#f0e9df] pb-2">
                    <dt className="text-[#8a7c6b]">Store Slug</dt>
                    <dd className="font-mono text-[#241b14]">{dashboard?.store.slug}</dd>
                  </div>
                  <div className="flex justify-between border-b border-[#f0e9df] pb-2">
                    <dt className="text-[#8a7c6b]">Location</dt>
                    <dd className="text-[#241b14]">
                      {[dashboard?.store.city, dashboard?.store.state, dashboard?.store.country]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#8a7c6b]">Currency</dt>
                    <dd className="text-[#241b14]">{dashboard?.store.currency || "INR"}</dd>
                  </div>
                </dl>
              </div>

              <div className="border border-[#e4dbce] bg-white p-6">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
                  INVENTORY ALERTS
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <h2 className="font-serif text-xl text-[#241b14]">Low & Out of Stock</h2>
                  <Link
                    href="/store-admin/inventory"
                    className="text-xs text-[#8e6d3d] hover:underline"
                  >
                    Manage →
                  </Link>
                </div>

                {dashboard?.data.inventory_alerts.length === 0 ? (
                  <p className="mt-4 text-xs text-[#8a7c6b]">
                    All store products currently have healthy stock levels.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {dashboard?.data.inventory_alerts.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between border-b border-[#f0e9df] pb-2 text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <p className="truncate font-medium text-[#241b14]">{item.name}</p>
                          <p className="font-mono text-[11px] text-[#8a7c6b]">{item.sku}</p>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 text-[11px] font-semibold ${
                            item.stock === 0
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* RECENT ORDERS + RECENT ACTIVITIES */}
          <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="border border-[#e4dbce] bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
                    RECENT TRANSACTIONS
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#241b14]">Recent Orders</h2>
                </div>
                <Link
                  href="/store-admin/orders"
                  className="text-xs font-medium text-[#8e6d3d] hover:underline"
                >
                  View All →
                </Link>
              </div>

              {dashboard?.data.recent_orders.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#8a7c6b]">
                  No orders found in this period.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#e6ddd0] text-[#8a7c6b]">
                      <tr>
                        <th className="py-2.5 pr-3">ORDER</th>
                        <th className="py-2.5 pr-3">CUSTOMER</th>
                        <th className="py-2.5 pr-3">STATUS</th>
                        <th className="py-2.5 text-right">AMOUNT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0e9df]">
                      {dashboard?.data.recent_orders.map((order) => (
                        <tr key={order.id}>
                          <td className="py-2.5 pr-3 font-mono font-medium">
                            <Link
                              href={`/store-admin/orders/${order.id}`}
                              className="text-[#241b14] hover:text-[#8e6d3d] hover:underline"
                            >
                              {order.order_number}
                            </Link>
                          </td>
                          <td className="py-2.5 pr-3 text-[#5c5043]">{order.customer_name}</td>
                          <td className="py-2.5 pr-3 capitalize">{order.status}</td>
                          <td className="py-2.5 text-right font-medium text-[#241b14]">
                            {formatINR(order.total_amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="border border-[#e4dbce] bg-white p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
                    AUDIT TRAIL
                  </p>
                  <h2 className="mt-1 font-serif text-2xl text-[#241b14]">
                    Recent Store Activities
                  </h2>
                </div>
                <Link
                  href="/store-admin/account?tab=activity"
                  className="text-xs font-medium text-[#8e6d3d] hover:underline"
                >
                  History →
                </Link>
              </div>

              {dashboard?.data.recent_activities.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#8a7c6b]">
                  No activity logged for this store yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {dashboard?.data.recent_activities.map((act) => (
                    <div
                      key={act.id}
                      className="border-b border-[#f0e9df] pb-2.5 text-xs last:border-none"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#8e6d3d]">
                          {act.action}
                        </span>
                        <span className="text-[11px] text-[#9b8d7c]">
                          {formatDateTime(act.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 text-[#3a3026]">{act.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}

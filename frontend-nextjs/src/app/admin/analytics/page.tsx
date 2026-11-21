"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

type Summary = {
  total_orders?: number;
  revenue?: number;
  total_revenue?: number;
  pending_orders?: number;
  delivered_orders?: number;
  paid_orders?: number;
  new_customers?: number;
  total_customers?: number;
  total_products?: number;
  average_order_value?: number;
};

type SalesDay = {
  sale_date?: string;
  date?: string;
  revenue?: number | string;
  orders?: number | string;
};

type Breakdown = {
  status?: string;
  payment_status?: string;
  category?: string;
  gender?: string;
  material?: string;
  orders?: number | string;
  quantity_sold?: number | string;
  sales?: number | string;
  total?: number | string;
};

type ProductSale = {
  product_id?: number;
  product_name?: string;
  total_sold?: number | string;
  sales?: number | string;
};

type AnalyticsData = {
  summary?: Summary;
  comparison?: Record<string, number | string>;
  daily_sales?: SalesDay[];
  order_statuses?: Breakdown[];
  payment_statuses?: Breakdown[];
  category_sales?: Breakdown[];
  gender_sales?: Breakdown[];
  material_sales?: Breakdown[];
  top_products?: ProductSale[];
  inventory?: Record<string, number | string>;
  customer_growth?: SalesDay[];
};

type ApiResponse = {
  status: string;
  message?: string;
  data?: AnalyticsData;
};

const money = (value: number | string | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const number = (value: number | string | undefined) =>
  new Intl.NumberFormat("en-IN").format(Number(value || 0));

const dateLabel = (value?: string) => {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
};

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

function BarChart({
  data,
}: {
  data: SalesDay[];
}) {
  const max = Math.max(
    1,
    ...data.map((item) => Number(item.revenue || 0))
  );

  if (!data.length) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-[#928a7d]">
        No sales data available for this period.
      </div>
    );
  }

  return (
    <div className="mt-7">
      <div className="flex h-64 items-end gap-2 sm:gap-4">
        {data.map((item, index) => {
          const revenue = Number(item.revenue || 0);
          const height = Math.max(3, (revenue / max) * 100);

          return (
            <div
              key={`${item.sale_date || item.date}-${index}`}
              className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2"
            >
              <div className="relative flex h-full w-full items-end justify-center">
                <div
                  title={`${money(revenue)} · ${number(item.orders)} orders`}
                  className="w-full max-w-12 rounded-t-sm bg-[#b08a4a] transition hover:bg-[#8d6b36]"
                  style={{ height: `${height}%` }}
                />
              </div>
              <span className="whitespace-nowrap text-[9px] text-[#82796c] sm:text-[11px]">
                {dateLabel(item.sale_date || item.date)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-[#eee9df] pt-4 text-xs text-[#81796e]">
        <span>Daily revenue</span>
        <span>Hover over bars for details</span>
      </div>
    </div>
  );
}

function BreakdownList({
  title,
  items,
  field,
}: {
  title: string;
  items: Breakdown[];
  field: "status" | "payment_status" | "category" | "gender" | "material";
}) {
  const max = Math.max(
    1,
    ...items.map((item) => Number(item.sales || item.orders || 0))
  );

  return (
    <section className="border border-[#e9e4da] bg-white p-5 sm:p-6">
      <h3 className="font-serif text-xl text-[#29251f]">{title}</h3>

      {!items.length ? (
        <p className="py-10 text-center text-sm text-[#928a7d]">
          No data available.
        </p>
      ) : (
        <div className="mt-6 space-y-5">
          {items.map((item, index) => {
            const value = Number(item.sales || item.orders || 0);
            const label = item[field] || "Other";

            return (
              <div key={`${label}-${index}`}>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="capitalize text-[#514a40]">
                    {String(label).replaceAll("_", " ")}
                  </span>
                  <span className="font-medium tabular-nums text-[#29251f]">
                    {item.sales !== undefined
                      ? money(value)
                      : number(value)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#f0ede7]">
                  <div
                    className="h-full rounded-full bg-[#b08a4a]"
                    style={{
                      width: `${Math.max(2, (value / max) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(today());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const loadAnalytics = useCallback(async () => {
    if (from > to) {
      setError("Start date cannot be after end date.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({ from, to });

      const response = await fetch(
        `${API}/api/admin/analytics/overview?${query.toString()}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }
      );

      if (response.status === 401 || response.status === 403) {
        window.location.href = "/admin/login";
        return;
      }

      const result = (await response.json()) as ApiResponse;

      if (!response.ok || result.status !== "success" || !result.data) {
        throw new Error(result.message || "Unable to load analytics.");
      }

      setData(result.data);
      setLastUpdated(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const summary = data?.summary || {};
  const dailySales = data?.daily_sales || [];

  const cards = useMemo(
    () => [
      {
        label: "Total Revenue",
        value: money(summary.revenue ?? summary.total_revenue),
        note: "Paid orders in selected period",
        icon: "₹",
      },
      {
        label: "Total Orders",
        value: number(summary.total_orders),
        note: "Orders received",
        icon: "▱",
      },
      {
        label: "Average Order Value",
        value: money(summary.average_order_value),
        note: "Average order amount",
        icon: "◇",
      },
      {
        label: "New Customers",
        value: number(summary.new_customers),
        note: "Customers added in period",
        icon: "♙",
      },
    ],
    [summary]
  );

  const inventory = data?.inventory || {};

  return (
    <main className="min-h-screen bg-[#f7f5f0] px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a17d43]">
              ELARVYN · BUSINESS INTELLIGENCE
            </p>
            <h1 className="font-serif text-3xl text-[#29251f] sm:text-4xl">
              Analytics Overview
            </h1>
            <p className="mt-2 text-sm text-[#81796e]">
              Understand sales, customers, products and business performance.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#81796e]">
                From
              </label>
              <input
                type="date"
                value={from}
                max={to}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-2 border border-[#e5e0d6] bg-white px-3 py-2.5 text-sm text-[#29251f] outline-none focus:border-[#a17d43]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#81796e]">
                To
              </label>
              <input
                type="date"
                value={to}
                max={today()}
                min={from}
                onChange={(e) => setTo(e.target.value)}
                className="mt-2 border border-[#e5e0d6] bg-white px-3 py-2.5 text-sm text-[#29251f] outline-none focus:border-[#a17d43]"
              />
            </div>

            <button
              type="button"
              onClick={loadAnalytics}
              disabled={loading}
              className="bg-[#b08a4a] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d6b36] disabled:opacity-60"
            >
              {loading ? "Loading..." : "Apply"}
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { label: "7 Days", days: 6 },
              { label: "30 Days", days: 29 },
              { label: "90 Days", days: 89 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setFrom(daysAgo(preset.days));
                  setTo(today());
                }}
                className="border border-[#e5e0d6] bg-white px-3 py-2 text-xs text-[#625d54] transition hover:border-[#a17d43] hover:text-[#8d6b36]"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] text-[#928a7d]">
            {lastUpdated ? `Last updated at ${lastUpdated}` : " "}
          </span>
        </div>

        {error && (
          <div className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="border border-[#e9e4da] bg-white p-12 text-center text-sm text-[#81796e]">
            Loading ELARVYN analytics...
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => (
                <div
                  key={card.label}
                  className="border border-[#e9e4da] bg-white p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#81796e]">
                      {card.label}
                    </p>
                    <span className="flex h-9 w-9 items-center justify-center border border-[#eee5d5] bg-[#faf7f1] font-serif text-lg text-[#a17d43]">
                      {card.icon}
                    </span>
                  </div>
                  <p className="mt-5 font-serif text-2xl text-[#29251f] sm:text-3xl">
                    {card.value}
                  </p>
                  <p className="mt-2 text-xs text-[#928a7d]">
                    {card.note}
                  </p>
                </div>
              ))}
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_1fr]">
              <div className="border border-[#e9e4da] bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">
                      SALES PERFORMANCE
                    </p>
                    <h2 className="mt-2 font-serif text-2xl text-[#29251f]">
                      Revenue Overview
                    </h2>
                  </div>
                  <span className="text-xs text-[#81796e]">
                    {from} – {to}
                  </span>
                </div>
                <BarChart data={dailySales} />
              </div>

              <div className="border border-[#e9e4da] bg-white p-5 sm:p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">
                  ORDER SUMMARY
                </p>
                <h2 className="mt-2 font-serif text-2xl text-[#29251f]">
                  Order Metrics
                </h2>

                <div className="mt-6 space-y-5">
                  {[
                    ["Paid Orders", summary.paid_orders],
                    ["Pending Orders", summary.pending_orders],
                    ["Delivered Orders", summary.delivered_orders],
                    ["Total Customers", summary.total_customers],
                    ["Total Products", summary.total_products],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="flex items-center justify-between border-b border-[#f0ede7] pb-4"
                    >
                      <span className="text-sm text-[#625d54]">
                        {label}
                      </span>
                      <span className="font-serif text-xl text-[#29251f]">
                        {number(value as number | string | undefined)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <BreakdownList
                title="Order Status"
                items={data?.order_statuses || []}
                field="status"
              />
              <BreakdownList
                title="Payment Status"
                items={data?.payment_statuses || []}
                field="payment_status"
              />
              <BreakdownList
                title="Category Performance"
                items={data?.category_sales || []}
                field="category"
              />
              <BreakdownList
                title="Gender-wise Sales"
                items={data?.gender_sales || []}
                field="gender"
              />
              <BreakdownList
                title="Material Performance"
                items={data?.material_sales || []}
                field="material"
              />

              <section className="border border-[#e9e4da] bg-white p-5 sm:p-6">
                <h3 className="font-serif text-xl text-[#29251f]">
                  Inventory Snapshot
                </h3>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    ["Total Products", inventory.total_products],
                    ["Low Stock", inventory.low_stock],
                    ["Out of Stock", inventory.out_of_stock],
                    ["Available Stock", inventory.available_stock],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="border border-[#eee9df] bg-[#fcfbf9] p-4"
                    >
                      <p className="text-[10px] uppercase tracking-wider text-[#81796e]">
                        {label}
                      </p>
                      <p className="mt-3 font-serif text-2xl text-[#29251f]">
                        {number(value as number | string | undefined)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </section>

            <section className="mt-6 border border-[#e9e4da] bg-white p-5 sm:p-6">
              <div className="mb-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">
                  PRODUCT INSIGHTS
                </p>
                <h2 className="mt-2 font-serif text-2xl text-[#29251f]">
                  Top Selling Products
                </h2>
              </div>

              {!data?.top_products?.length ? (
                <p className="py-8 text-center text-sm text-[#928a7d]">
                  No product sales available for this period.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left">
                    <thead>
                      <tr className="border-y border-[#eee9df] text-[10px] uppercase tracking-wider text-[#81796e]">
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3 text-right">Units Sold</th>
                        <th className="px-4 py-3 text-right">Sales</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.top_products.map((product, index) => (
                        <tr
                          key={product.product_id || index}
                          className="border-b border-[#f0ede7] text-sm"
                        >
                          <td className="px-4 py-4 text-[#29251f]">
                            <span className="mr-3 text-xs text-[#a17d43]">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            {product.product_name || "Unnamed product"}
                          </td>
                          <td className="px-4 py-4 text-right text-[#625d54]">
                            {number(product.total_sold)}
                          </td>
                          <td className="px-4 py-4 text-right font-medium text-[#29251f]">
                            {money(product.sales)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <p className="mt-6 text-center text-[10px] tracking-wider text-[#a49b8e]">
              ELARVYN · FINE JEWELLERY HOUSE · BUSINESS ANALYTICS
            </p>
          </>
        )}
      </div>
    </main>
  );
}

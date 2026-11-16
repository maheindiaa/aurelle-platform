"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Row = Record<string, string | number | null>;

type DashboardData = {
  summary: {
    total_products: number;
    total_customers: number;
    total_orders: number;
    total_revenue: number;
    pending_orders: number;
    low_stock_count: number;
  };
  low_stock_products: Row[];
  order_statuses: Row[];
  daily_sales: Row[];
  top_products: Row[];
  category_sales: Row[];
  recent_orders: Row[];
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const value = (row: Row, ...keys: string[]) => {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) return row[key];
  }
  return "—";
};

export default function AdminDashboard() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const response = await fetch(
          `${API}/api/admin/dashboard/summary`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );

        if (response.status === 401 || response.status === 403) {
          router.replace("/admin/login");
          return;
        }

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
          throw new Error(result.message || "Unable to load dashboard.");
        }

        if (active) setData(result.data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm tracking-widest text-[#927d64]">
        LOADING ELARVYN DASHBOARD...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 pt-24 lg:p-10">
        <h1 className="font-serif text-3xl text-[#241b14]">
          Dashboard unavailable
        </h1>
        <p className="mt-3 text-sm text-red-700">
          {error || "No dashboard data received."}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-5 border border-[#c9a875] px-5 py-3 text-xs tracking-widest"
        >
          TRY AGAIN
        </button>
      </div>
    );
  }

  const stats = [
    { label: "TOTAL REVENUE", amount: money(data.summary.total_revenue), icon: "₹" },
    { label: "TOTAL ORDERS", amount: data.summary.total_orders, icon: "▱" },
    { label: "CUSTOMERS", amount: data.summary.total_customers, icon: "♙" },
    { label: "PRODUCTS", amount: data.summary.total_products, icon: "◇" },
    { label: "PENDING ORDERS", amount: data.summary.pending_orders, icon: "◷" },
    { label: "LOW STOCK ITEMS", amount: data.summary.low_stock_count, icon: "!" },
  ];

  const maxRevenue = Math.max(
    1,
    ...data.daily_sales.map((item) =>
      Number(value(item, "revenue", "total_revenue", "sales"))
    )
  );

  return (
    <div className="min-h-screen p-5 pt-24 sm:p-7 sm:pt-24 lg:p-10">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-[#a18459]">
            ELARVYN / OVERVIEW
          </p>
          <h1 className="mt-3 font-serif text-3xl text-[#241b14] sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#817568]">
            Your business at a glance.
          </p>
        </div>

        <div className="text-xs tracking-widest text-[#927d64]">
          LIVE STORE DATA
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="border border-[#e6ded1] bg-white p-5 shadow-sm transition hover:border-[#c9a875]"
          >
            <div className="flex items-center justify-between">
              <p className="text-[10px] tracking-[0.17em] text-[#897b6c]">
                {stat.label}
              </p>
              <span className="text-xl text-[#b18c58]">{stat.icon}</span>
            </div>
            <p className="mt-5 font-serif text-3xl text-[#241b14]">
              {stat.amount}
            </p>
          </div>
        ))}
      </div>

      {/* SALES AND ORDERS */}
      <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="border border-[#e6ded1] bg-white p-5 sm:p-7 xl:col-span-2">
          <div className="mb-7">
            <p className="text-[10px] tracking-[0.2em] text-[#a18459]">
              PERFORMANCE
            </p>
            <h2 className="mt-2 font-serif text-2xl text-[#241b14]">
              Daily Revenue
            </h2>
            <p className="mt-1 text-xs text-[#897b6c]">
              Paid orders · Last 7 days
            </p>
          </div>

          {data.daily_sales.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#897b6c]">
              No sales data available yet.
            </p>
          ) : (
            <div className="flex h-56 items-end gap-3 border-b border-[#e6ded1] pb-2 sm:gap-5">
              {data.daily_sales.map((item, index) => {
                const revenue = Number(
                  value(item, "revenue", "total_revenue", "sales")
                );
                const height = Math.max(3, (revenue / maxRevenue) * 100);

                return (
                  <div
                    key={index}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="max-w-full truncate text-[9px] text-[#897b6c]">
                      {revenue > 0 ? money(revenue) : ""}
                    </span>
                    <div
                      className="w-full max-w-12 rounded-t-sm bg-[#c9a875] transition-all hover:bg-[#9c7747]"
                      style={{ height: `${height}%` }}
                      title={money(revenue)}
                    />
                    <span className="text-[9px] text-[#897b6c]">
                      {String(value(item, "date", "day", "label")).slice(5, 10)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="border border-[#e6ded1] bg-white p-5 sm:p-7">
          <p className="text-[10px] tracking-[0.2em] text-[#a18459]">
            ORDER MANAGEMENT
          </p>
          <h2 className="mb-6 mt-2 font-serif text-2xl text-[#241b14]">
            Order Status
          </h2>

          {data.order_statuses.length === 0 ? (
            <p className="text-sm text-[#897b6c]">No orders available.</p>
          ) : (
            <div className="space-y-5">
              {data.order_statuses.map((item, index) => (
                <div key={index}>
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="capitalize text-[#65584b]">
                      {value(item, "status", "order_status")}
                    </span>
                    <strong className="text-[#241b14]">
                      {value(item, "total", "count", "order_count")}
                    </strong>
                  </div>
                  <div className="h-1.5 overflow-hidden bg-[#eee8df]">
                    <div
                      className="h-full bg-[#c9a875]"
                      style={{
                        width: `${Math.min(
                          100,
                          (Number(value(item, "total", "count", "order_count")) /
                            Math.max(
                              1,
                              ...data.order_statuses.map((x) =>
                                Number(value(x, "total", "count", "order_count"))
                              )
                            )) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* TOP PRODUCTS AND CATEGORY SALES */}
      <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="border border-[#e6ded1] bg-white p-5 sm:p-7">
          <p className="text-[10px] tracking-[0.2em] text-[#a18459]">
            BEST PERFORMERS
          </p>
          <h2 className="mb-6 mt-2 font-serif text-2xl text-[#241b14]">
            Top Selling Products
          </h2>
          {data.top_products.length === 0 ? (
            <p className="text-sm text-[#897b6c]">No product sales yet.</p>
          ) : (
            <div className="space-y-4">
              {data.top_products.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-3 border-b border-[#eee8df] pb-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-serif text-lg text-[#b18c58]">
                      0{index + 1}
                    </span>
                    <span className="truncate text-sm text-[#40352b]">
                      {value(item, "product_name", "name")}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-[#897b6c]">
                    {value(item, "quantity_sold", "total_sold", "quantity")} sold
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="border border-[#e6ded1] bg-white p-5 sm:p-7">
          <p className="text-[10px] tracking-[0.2em] text-[#a18459]">
            PRODUCT PERFORMANCE
          </p>
          <h2 className="mb-6 mt-2 font-serif text-2xl text-[#241b14]">
            Category Sales
          </h2>
          {data.category_sales.length === 0 ? (
            <p className="text-sm text-[#897b6c]">No category sales yet.</p>
          ) : (
            <div className="space-y-4">
              {data.category_sales.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-3 border-b border-[#eee8df] pb-3"
                >
                  <span className="text-sm capitalize text-[#40352b]">
                    {value(item, "category", "category_name")}
                  </span>
                  <span className="text-sm text-[#9a7950]">
                    {money(Number(value(item, "revenue", "total_sales", "sales")))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* LOW STOCK */}
      <section className="mt-7 border border-[#e6ded1] bg-white p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-[0.2em] text-[#a18459]">
              INVENTORY ALERT
            </p>
            <h2 className="mt-2 font-serif text-2xl text-[#241b14]">
              Low Stock Products
            </h2>
          </div>
          <span className="text-xs text-[#9b6647]">
            Reorder threshold: 5
          </span>
        </div>

        {data.low_stock_products.length === 0 ? (
          <p className="text-sm text-[#897b6c]">No low-stock products.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead className="border-b border-[#e6ded1] text-[10px] tracking-widest text-[#897b6c]">
                <tr>
                  <th className="py-3">PRODUCT</th>
                  <th className="py-3">SKU</th>
                  <th className="py-3">STOCK</th>
                  <th className="py-3">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {data.low_stock_products.map((item, index) => {
                  const stock = Number(value(item, "stock", "quantity"));
                  return (
                    <tr key={index} className="border-b border-[#f0ebe4]">
                      <td className="py-4 text-[#40352b]">
                        {value(item, "name", "product_name")}
                      </td>
                      <td className="py-4 text-xs text-[#897b6c]">
                        {value(item, "sku")}
                      </td>
                      <td className="py-4 font-semibold text-[#241b14]">
                        {stock}
                      </td>
                      <td className="py-4">
                        <span className="text-xs text-[#a15f3e]">
                          {stock === 0 ? "Out of stock" : "Low stock"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* RECENT ORDERS */}
      <section className="mt-7 border border-[#e6ded1] bg-white p-5 sm:p-7">
        <p className="text-[10px] tracking-[0.2em] text-[#a18459]">
          LATEST ACTIVITY
        </p>
        <h2 className="mb-6 mt-2 font-serif text-2xl text-[#241b14]">
          Recent Orders
        </h2>

        {data.recent_orders.length === 0 ? (
          <p className="text-sm text-[#897b6c]">No recent orders.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-[#e6ded1] text-[10px] tracking-widest text-[#897b6c]">
                <tr>
                  <th className="py-3">ORDER</th>
                  <th className="py-3">CUSTOMER</th>
                  <th className="py-3">TOTAL</th>
                  <th className="py-3">STATUS</th>
                  <th className="py-3">PAYMENT</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_orders.map((item, index) => (
                  <tr key={index} className="border-b border-[#f0ebe4]">
                    <td className="py-4 text-xs text-[#9a7950]">
                      {value(item, "order_number")}
                    </td>
                    <td className="py-4 text-xs text-[#65584b]">
                      {value(item, "customer_email", "customer_name")}
                    </td>
                    <td className="py-4 text-xs text-[#241b14]">
                      {money(Number(value(item, "total_amount")))}
                    </td>
                    <td className="py-4 text-xs capitalize text-[#65584b]">
                      {value(item, "status")}
                    </td>
                    <td className="py-4 text-xs capitalize text-[#65584b]">
                      {value(item, "payment_status")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="mt-10 border-t border-[#e6ded1] py-5 text-center text-[9px] tracking-[0.2em] text-[#9b8a75]">
        ELARVYN · FINE JEWELLERY HOUSE · ADMINISTRATION
      </footer>
    </div>
  );
}

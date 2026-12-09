"use client";

import { useCallback, useEffect, useState } from "react";
import {
  formatINR,
  STORE_ADMIN_API_BASE,
  storeAdminFetch,
} from "@/lib/store-admin/api";

type SalesReport = {
  filters: { from: string; to: string; period: string };
  summary: {
    order_count: number;
    paid_order_count: number;
    total_sales: number;
    total_discounts: number;
    average_order_value: number;
  };
  data: {
    period_label: string;
    order_count: number | string;
    paid_orders: number | string;
    sales_amount: number | string;
  }[];
};

function defaultRange() {
  const to = new Date().toISOString().slice(0, 10);
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 29);
  return { from: fromDate.toISOString().slice(0, 10), to };
}

export default function StoreAdminSalesReportPage() {
  const init = defaultRange();
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [period, setPeriod] = useState("daily");
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ from, to, period });
      const res = await storeAdminFetch<SalesReport>(
        `/api/store-admin/reports/sales?${params.toString()}`
      );
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load sales report.");
    } finally {
      setLoading(false);
    }
  }, [from, to, period]);

  useEffect(() => {
    load();
  }, [load]);

  const csvUrl = `${STORE_ADMIN_API_BASE}/api/store-admin/reports/sales?${new URLSearchParams(
    { from, to, period, format: "csv" }
  ).toString()}`;

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            ANALYTICS & REPORTING
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Sales Report</h1>
        </div>
        <a
          href={csvUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-[#17120e] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#e7d1a9]"
        >
          EXPORT CSV
        </a>
      </div>

      <div className="mb-6 grid gap-3 border border-[#e4dbce] bg-white p-4 sm:grid-cols-3">
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="border border-[#e4dbce] px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="border border-[#e4dbce] px-3 py-2 text-sm"
        />
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm"
        >
          <option value="daily">Daily Breakdown</option>
          <option value="weekly">Weekly Breakdown</option>
          <option value="monthly">Monthly Breakdown</option>
        </select>
      </div>

      {error && (
        <div className="mb-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {report && (
        <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#8a7c6b]">PAID SALES</p>
            <p className="mt-2 font-serif text-2xl text-[#241b14]">
              {formatINR(report.summary.total_sales)}
            </p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#8a7c6b]">TOTAL ORDERS</p>
            <p className="mt-2 font-serif text-2xl text-[#241b14]">
              {report.summary.order_count}
            </p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#8a7c6b]">PAID ORDERS</p>
            <p className="mt-2 font-serif text-2xl text-[#241b14]">
              {report.summary.paid_order_count}
            </p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#8a7c6b]">AVERAGE ORDER VALUE</p>
            <p className="mt-2 font-serif text-2xl text-[#241b14]">
              {formatINR(report.summary.average_order_value)}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-10 text-center text-xs tracking-widest text-[#8a7c6b]">
          GENERATING REPORT...
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">PERIOD</th>
                <th className="px-4 py-3">TOTAL ORDERS</th>
                <th className="px-4 py-3">PAID ORDERS</th>
                <th className="px-4 py-3 text-right">PAID SALES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {!report?.data?.length ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-[#8a7c6b]">
                    No sales records in this date range.
                  </td>
                </tr>
              ) : (
                report.data.map((row) => (
                  <tr key={row.period_label}>
                    <td className="px-4 py-3 font-mono text-xs">{row.period_label}</td>
                    <td className="px-4 py-3 text-xs">{row.order_count}</td>
                    <td className="px-4 py-3 text-xs">{row.paid_orders}</td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatINR(row.sales_amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

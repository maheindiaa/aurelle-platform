"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  formatDateTime,
  formatINR,
  STORE_ADMIN_API_BASE,
  storeAdminFetch,
} from "@/lib/store-admin/api";

type OrderReport = {
  by_status: { status: string; count: number | string; total_amount: number | string }[];
  data: {
    id: number;
    order_number: string;
    customer_name: string;
    status: string;
    payment_status: string;
    total_amount: number | string;
    created_at: string;
  }[];
};

function defaultRange() {
  const to = new Date().toISOString().slice(0, 10);
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 29);
  return { from: fromDate.toISOString().slice(0, 10), to };
}

export default function StoreAdminOrderReportPage() {
  const init = defaultRange();
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [report, setReport] = useState<OrderReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await storeAdminFetch<OrderReport>(
        `/api/store-admin/reports/orders?${new URLSearchParams({ from, to }).toString()}`
      );
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load order report.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const csvUrl = `${STORE_ADMIN_API_BASE}/api/store-admin/reports/orders?${new URLSearchParams(
    { from, to, format: "csv" }
  ).toString()}`;

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            ANALYTICS & REPORTING
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Order Report</h1>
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

      <div className="mb-6 grid gap-3 border border-[#e4dbce] bg-white p-4 sm:grid-cols-2">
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
      </div>

      {error && (
        <div className="mb-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {report && report.by_status.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {report.by_status.map((item) => (
            <div key={item.status} className="border border-[#e4dbce] bg-white p-4">
              <p className="text-[11px] uppercase text-[#8a7c6b]">{item.status}</p>
              <p className="mt-1 font-serif text-2xl text-[#241b14]">{item.count}</p>
              <p className="mt-1 text-xs text-[#6e6255]">
                {formatINR(item.total_amount)}
              </p>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-10 text-center text-xs tracking-widest text-[#8a7c6b]">
          GENERATING REPORT...
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">ORDER #</th>
                <th className="px-4 py-3">CUSTOMER</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-4 py-3">PAYMENT</th>
                <th className="px-4 py-3">DATE</th>
                <th className="px-4 py-3 text-right">AMOUNT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {!report?.data?.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#8a7c6b]">
                    No orders in this date range.
                  </td>
                </tr>
              ) : (
                report.data.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      <Link href={`/store-admin/orders/${o.id}`} className="hover:underline">
                        {o.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs">{o.customer_name}</td>
                    <td className="px-4 py-3 text-xs capitalize">{o.status}</td>
                    <td className="px-4 py-3 text-xs capitalize">{o.payment_status}</td>
                    <td className="px-4 py-3 text-xs text-[#6e6255]">
                      {formatDateTime(o.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatINR(o.total_amount)}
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

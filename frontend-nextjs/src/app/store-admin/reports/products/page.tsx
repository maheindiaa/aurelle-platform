"use client";

import { useCallback, useEffect, useState } from "react";
import {
  formatINR,
  STORE_ADMIN_API_BASE,
  storeAdminFetch,
} from "@/lib/store-admin/api";

type ProductPerf = {
  id: number;
  name: string;
  sku: string;
  category?: string | null;
  price: number | string;
  stock: number;
  status: string;
  units_sold: number | string;
  revenue: number | string;
};

function defaultRange() {
  const to = new Date().toISOString().slice(0, 10);
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 29);
  return { from: fromDate.toISOString().slice(0, 10), to };
}

export default function StoreAdminProductReportPage() {
  const init = defaultRange();
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [rows, setRows] = useState<ProductPerf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await storeAdminFetch<{ data: ProductPerf[] }>(
        `/api/store-admin/reports/products?${new URLSearchParams({ from, to }).toString()}`
      );
      setRows(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load product report.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const csvUrl = `${STORE_ADMIN_API_BASE}/api/store-admin/reports/products?${new URLSearchParams(
    { from, to, format: "csv" }
  ).toString()}`;

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            ANALYTICS & REPORTING
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">
            Product Performance Report
          </h1>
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

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-10 text-center text-xs tracking-widest text-[#8a7c6b]">
          GENERATING REPORT...
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">PRODUCT</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">PRICE</th>
                <th className="px-4 py-3">STOCK</th>
                <th className="px-4 py-3">UNITS SOLD</th>
                <th className="px-4 py-3 text-right">PAID REVENUE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#8a7c6b]">
                    No products found.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-medium text-[#241b14]">{r.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#6e6255]">{r.sku}</td>
                    <td className="px-4 py-3 text-xs">{formatINR(r.price)}</td>
                    <td className="px-4 py-3 text-xs">{r.stock}</td>
                    <td className="px-4 py-3 text-xs font-semibold">{r.units_sold}</td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatINR(r.revenue)}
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

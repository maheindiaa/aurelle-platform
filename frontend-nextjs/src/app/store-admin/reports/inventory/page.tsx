"use client";

import { useCallback, useEffect, useState } from "react";
import {
  formatDateTime,
  formatINR,
  STORE_ADMIN_API_BASE,
  storeAdminFetch,
} from "@/lib/store-admin/api";

type InventoryReport = {
  summary: {
    total_products: number;
    low_stock: number;
    out_of_stock: number;
    movements_count: number;
  };
  products: {
    id: number;
    name: string;
    sku: string;
    category?: string | null;
    price: number | string;
    stock: number;
    status: string;
  }[];
  movements: {
    id: number;
    product_name: string;
    product_sku: string;
    movement_type: string;
    quantity: number;
    previous_stock: number;
    new_stock: number;
    created_at: string;
  }[];
};

function defaultRange() {
  const to = new Date().toISOString().slice(0, 10);
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 29);
  return { from: fromDate.toISOString().slice(0, 10), to };
}

export default function StoreAdminInventoryReportPage() {
  const init = defaultRange();
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [report, setReport] = useState<InventoryReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await storeAdminFetch<InventoryReport>(
        `/api/store-admin/reports/inventory?${new URLSearchParams({ from, to }).toString()}`
      );
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load inventory report.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const csvUrl = `${STORE_ADMIN_API_BASE}/api/store-admin/reports/inventory?${new URLSearchParams(
    { from, to, format: "csv" }
  ).toString()}`;

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            ANALYTICS & REPORTING
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Inventory Report</h1>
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

      {report && (
        <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#8a7c6b]">TOTAL PRODUCTS</p>
            <p className="mt-2 font-serif text-2xl">{report.summary.total_products}</p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#a17d43]">LOW STOCK</p>
            <p className="mt-2 font-serif text-2xl text-[#a17d43]">
              {report.summary.low_stock}
            </p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#a34848]">OUT OF STOCK</p>
            <p className="mt-2 font-serif text-2xl text-[#a34848]">
              {report.summary.out_of_stock}
            </p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#8a7c6b]">MOVEMENTS IN PERIOD</p>
            <p className="mt-2 font-serif text-2xl">{report.summary.movements_count}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-10 text-center text-xs tracking-widest text-[#8a7c6b]">
          GENERATING REPORT...
        </div>
      ) : (
        <div className="space-y-6">
          <div className="overflow-x-auto border border-[#e4dbce] bg-white">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
                <tr>
                  <th className="px-4 py-3">PRODUCT</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">PRICE</th>
                  <th className="px-4 py-3">STOCK</th>
                  <th className="px-4 py-3">HEALTH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eee7dd]">
                {report?.products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                    <td className="px-4 py-3 text-xs">{formatINR(p.price)}</td>
                    <td className="px-4 py-3 font-semibold">{p.stock}</td>
                    <td className="px-4 py-3 text-xs">
                      {p.stock === 0
                        ? "Out of Stock"
                        : p.stock <= 5
                        ? "Low Stock"
                        : "Healthy"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border border-[#e4dbce] bg-white p-6">
            <h2 className="font-serif text-xl text-[#241b14]">
              Movements in Selected Period
            </h2>
            {!report?.movements.length ? (
              <p className="mt-3 text-xs text-[#8a7c6b]">
                No stock movements recorded in this date range.
              </p>
            ) : (
              <div className="mt-4 space-y-2 text-xs">
                {report.movements.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap justify-between border-b border-[#f0e9df] pb-2"
                  >
                    <span>
                      <strong>{m.product_name}</strong> ({m.product_sku}) · {m.movement_type}{" "}
                      {m.previous_stock} → {m.new_stock}
                    </span>
                    <span className="text-[#8a7c6b]">{formatDateTime(m.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

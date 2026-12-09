"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatDateTime, storeAdminFetch } from "@/lib/store-admin/api";

type Movement = {
  id: number;
  product_name: string;
  product_sku: string;
  movement_type: "increase" | "decrease" | "set";
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reason?: string | null;
  performed_by_name?: string | null;
  performed_by_user_id?: string | null;
  created_at: string;
};

export default function StoreAdminInventoryHistoryPage() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (typeFilter) params.set("movement_type", typeFilter);
      if (from) params.set("from", from);
      if (to) params.set("to", to);

      const res = await storeAdminFetch<{ data: Movement[] }>(
        `/api/store-admin/inventory/history?${params.toString()}`
      );
      setMovements(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inventory history.");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, from, to]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            INVENTORY / AUDIT TRAIL
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">
            Stock Movement History
          </h1>
        </div>
        <Link
          href="/store-admin/inventory"
          className="border border-[#d8cfc1] bg-white px-4 py-2 text-xs text-[#514638]"
        >
          ← Back to Inventory
        </Link>
      </div>

      <div className="mb-6 grid gap-3 border border-[#e4dbce] bg-white p-4 sm:grid-cols-3">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm"
        >
          <option value="">All Movement Types</option>
          <option value="increase">Stock In (Increase)</option>
          <option value="decrease">Stock Out (Decrease)</option>
          <option value="set">Manual Set</option>
        </select>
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
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING HISTORY...
        </div>
      ) : movements.length === 0 ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-sm text-[#8a7c6b]">
          No stock movements recorded for these filters.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">DATE</th>
                <th className="px-4 py-3">PRODUCT / SKU</th>
                <th className="px-4 py-3">TYPE</th>
                <th className="px-4 py-3">CHANGE</th>
                <th className="px-4 py-3">REASON</th>
                <th className="px-4 py-3">ACTOR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 text-xs text-[#6e6255]">
                    {formatDateTime(m.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#241b14]">{m.product_name}</p>
                    <p className="font-mono text-xs text-[#8a7c6b]">{m.product_sku}</p>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">{m.movement_type}</td>
                  <td className="px-4 py-3 text-xs">
                    {m.previous_stock} → <strong>{m.new_stock}</strong>{" "}
                    <span className="text-[#8a7c6b]">(qty {m.quantity})</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#514638]">{m.reason || "—"}</td>
                  <td className="px-4 py-3 text-xs text-[#6e6255]">
                    {m.performed_by_name
                      ? `${m.performed_by_name} (${m.performed_by_user_id || ""})`
                      : "System"}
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

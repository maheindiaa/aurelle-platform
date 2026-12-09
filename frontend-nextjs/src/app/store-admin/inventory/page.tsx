"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { formatINR, storeAdminFetch } from "@/lib/store-admin/api";

type InventoryProduct = {
  id: number;
  name: string;
  sku: string;
  category?: string | null;
  price: number | string;
  stock: number;
  status: string;
};

type InventoryResponse = {
  summary: {
    total_skus: number;
    total_units: number;
    low_stock_count: number;
    out_of_stock_count: number;
  };
  data: InventoryProduct[];
};

function InventoryContent() {
  const searchParams = useSearchParams();
  const initialFilter = searchParams.get("filter") || "all";

  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [summary, setSummary] = useState<InventoryResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState(initialFilter);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Adjustment modal
  const [adjusting, setAdjusting] = useState<InventoryProduct | null>(null);
  const [movementType, setMovementType] = useState<"increase" | "decrease" | "set">(
    "increase"
  );
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (stockFilter !== "all") params.set("stock_filter", stockFilter);

      const res = await storeAdminFetch<InventoryResponse>(
        `/api/store-admin/inventory?${params.toString()}`
      );
      setSummary(res.summary);
      setProducts(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load inventory.");
    } finally {
      setLoading(false);
    }
  }, [search, stockFilter]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  async function handleAdjust(e: FormEvent) {
    e.preventDefault();
    if (!adjusting) return;
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const res = await storeAdminFetch<{
        previous_stock: number;
        new_stock: number;
      }>("/api/store-admin/inventory/adjust", {
        method: "POST",
        requireCsrf: true,
        body: JSON.stringify({
          product_id: adjusting.id,
          movement_type: movementType,
          quantity: Number(quantity),
          reason: reason.trim(),
        }),
      });
      setNotice(
        `${adjusting.name} stock updated: ${res.previous_stock} → ${res.new_stock}.`
      );
      setAdjusting(null);
      setQuantity("");
      setReason("");
      await loadInventory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Stock adjustment failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            INVENTORY CONTROL
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">
            Store Stock Management
          </h1>
          <p className="mt-1 text-sm text-[#7a6d5f]">
            Monitor stock health, adjust quantities with transactional safety, and track inventory movements.
          </p>
        </div>

        <Link
          href="/store-admin/inventory/history"
          className="border border-[#c9a875] bg-white px-4 py-2.5 text-xs font-semibold tracking-wider text-[#4f3b22] hover:bg-[#faf6ee]"
        >
          VIEW INVENTORY HISTORY
        </Link>
      </div>

      {summary && (
        <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#8a7c6b]">TOTAL SKUs</p>
            <p className="mt-2 font-serif text-2xl text-[#241b14]">{summary.total_skus}</p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#8a7c6b]">AVAILABLE UNITS</p>
            <p className="mt-2 font-serif text-2xl text-[#241b14]">{summary.total_units}</p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#a17d43]">LOW STOCK ALERTS</p>
            <p className="mt-2 font-serif text-2xl text-[#a17d43]">
              {summary.low_stock_count}
            </p>
          </div>
          <div className="border border-[#e4dbce] bg-white p-4">
            <p className="text-[11px] text-[#a34848]">OUT OF STOCK</p>
            <p className="mt-2 font-serif text-2xl text-[#a34848]">
              {summary.out_of_stock_count}
            </p>
          </div>
        </div>
      )}

      <div className="mb-6 grid gap-3 border border-[#e4dbce] bg-white p-4 sm:grid-cols-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by SKU, product name, or category..."
          className="border border-[#e4dbce] px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        />
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        >
          <option value="all">All Stock Levels</option>
          <option value="low_stock">Low Stock (1–5 units)</option>
          <option value="out_of_stock">Out of Stock (0 units)</option>
          <option value="in_stock">Healthy Stock (&gt; 5 units)</option>
        </select>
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

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING INVENTORY...
        </div>
      ) : products.length === 0 ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-sm text-[#8a7c6b]">
          No matching inventory items found.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">PRODUCT</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">PRICE</th>
                <th className="px-4 py-3">AVAILABLE STOCK</th>
                <th className="px-4 py-3">HEALTH</th>
                <th className="px-4 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-[#241b14]">{p.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#514638]">{p.sku}</td>
                  <td className="px-4 py-3 text-xs">{formatINR(p.price)}</td>
                  <td className="px-4 py-3 font-semibold text-[#241b14]">{p.stock}</td>
                  <td className="px-4 py-3 text-xs">
                    {p.stock === 0 ? (
                      <span className="bg-red-50 px-2 py-0.5 font-medium text-red-700">
                        Out of Stock
                      </span>
                    ) : p.stock <= 5 ? (
                      <span className="bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                        Low Stock
                      </span>
                    ) : (
                      <span className="bg-green-50 px-2 py-0.5 font-medium text-green-700">
                        In Stock
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjusting(p);
                        setMovementType("increase");
                        setQuantity("1");
                        setReason("");
                      }}
                      className="bg-[#17120e] px-3 py-1.5 text-xs font-medium text-[#e7d1a9]"
                    >
                      Adjust Stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* STOCK ADJUSTMENT MODAL */}
      {adjusting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form
            onSubmit={handleAdjust}
            className="w-full max-w-md border border-[#c9a875] bg-white p-6"
          >
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
              STOCK ADJUSTMENT
            </p>
            <h2 className="mt-1 font-serif text-2xl text-[#241b14]">{adjusting.name}</h2>
            <p className="mt-1 font-mono text-xs text-[#7a6d5f]">
              SKU: {adjusting.sku} · Current Stock: {adjusting.stock}
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[#6e6255]">Movement Type</label>
                <select
                  value={movementType}
                  onChange={(e) =>
                    setMovementType(e.target.value as "increase" | "decrease" | "set")
                  }
                  className="w-full border border-[#e4dbce] bg-white px-3 py-2 text-sm"
                >
                  <option value="increase">Stock In (Increase)</option>
                  <option value="decrease">Stock Out (Decrease)</option>
                  <option value="set">Set Exact Count</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6e6255]">Quantity *</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6e6255]">Reason / Reference</label>
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Boutique restock, showroom transfer, audit"
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAdjusting(null)}
                className="border border-[#e4dbce] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#17120e] px-5 py-2 text-xs font-semibold text-[#e7d1a9]"
              >
                {saving ? "UPDATING..." : "APPLY ADJUSTMENT"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function StoreAdminInventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING INVENTORY...
        </div>
      }
    >
      <InventoryContent />
    </Suspense>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

type Product = {
  id: number;
  name: string;
  sku?: string | null;
  stock: number | string;
  status?: string;
};

type Movement = {
  id: number;
  movement_type: "increase" | "decrease" | "set";
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reason?: string | null;
  created_at?: string;
};

type HistoryResult = {
  status: string;
  product: string;
  total: number;
  data: Movement[];
};

type ApiResult<T> = {
  status: string;
  message?: string;
  data?: T;
  errors?: Record<string, string>;
  total?: number;
  previous_stock?: number;
  new_stock?: number;
};

type MovementType = "increase" | "decrease" | "set";

const inputClass =
  "w-full border border-[#e7e1d7] bg-white px-3 py-2.5 text-sm text-[#29251f] outline-none focus:border-[#a17d43]";

async function getCsrfToken(): Promise<string> {
  const response = await fetch(`${API}/api/admin/csrf`, {
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  const result = await response.json();

  if (!response.ok || !result.csrf?.hash) {
    throw new Error("Unable to get security token. Please login again.");
  }

  return result.csrf.hash;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401 || response.status === 403) {
    window.location.href = "/admin/login";
    throw new Error("Admin session expired. Please login again.");
  }

  const result = await response.json();

  if (!response.ok || result.status !== "success") {
    const validationMessage = result.errors
      ? Object.values(result.errors).join(" ")
      : "";

    throw new Error(
      result.message || validationMessage || "Request failed."
    );
  }

  return result;
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [movementType, setMovementType] =
    useState<MovementType>("increase");

  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  const [historyProduct, setHistoryProduct] =
    useState<Product | null>(null);

  const [history, setHistory] = useState<Movement[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await apiRequest<Product[]>("/api/admin/inventory");
      setProducts(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load inventory."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const totalProducts = products.length;

  const totalStock = products.reduce(
    (sum, product) => sum + Number(product.stock || 0),
    0
  );

  const lowStock = products.filter((product) => {
    const stock = Number(product.stock || 0);
    return stock > 0 && stock <= 5;
  }).length;

  const outOfStock = products.filter(
    (product) => Number(product.stock || 0) === 0
  ).length;

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase().trim();

    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(term) ||
        (product.sku || "").toLowerCase().includes(term);

      const stock = Number(product.stock || 0);

      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "in-stock" && stock > 5) ||
        (stockFilter === "low-stock" && stock > 0 && stock <= 5) ||
        (stockFilter === "out-of-stock" && stock === 0);

      return matchesSearch && matchesStock;
    });
  }, [products, search, stockFilter]);

  function openAdjustment(product: Product) {
    setSelectedProduct(product);
    setMovementType("increase");
    setQuantity("");
    setReason("");
    setError("");
    setNotice("");
  }

  function closeAdjustment() {
    setSelectedProduct(null);
    setQuantity("");
    setReason("");
  }

  async function submitAdjustment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedProduct) return;

    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount < 0) {
      setError("Please enter a valid whole number.");
      return;
    }

    if (movementType !== "set" && amount <= 0) {
      setError("Increase or decrease quantity must be greater than zero.");
      return;
    }

    if (
      movementType === "decrease" &&
      amount > Number(selectedProduct.stock)
    ) {
      setError("Decrease quantity cannot exceed available stock.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const csrf = await getCsrfToken();

      const result = await apiRequest("/api/admin/inventory/adjust", {
        method: "POST",
        headers: {
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({
          product_id: selectedProduct.id,
          movement_type: movementType,
          quantity: amount,
          reason: reason.trim(),
        }),
      });

      setNotice(
        `Stock updated successfully. New stock: ${result.new_stock}`
      );

      closeAdjustment();
      await loadInventory();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Stock adjustment failed."
      );
    } finally {
      setSaving(false);
    }
  }

  async function openHistory(product: Product) {
    setHistoryProduct(product);
    setHistory([]);
    setHistoryLoading(true);
    setError("");

    try {
      const result = await apiRequest<Movement[]>(
        `/api/admin/inventory/history/${product.id}`
      );

      setHistory(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load stock history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  function stockLabel(stockValue: number | string) {
    const stock = Number(stockValue || 0);

    if (stock === 0) {
      return {
        label: "Out of stock",
        className: "bg-red-50 text-red-700",
      };
    }

    if (stock <= 5) {
      return {
        label: "Low stock",
        className: "bg-amber-50 text-amber-700",
      };
    }

    return {
      label: "In stock",
      className: "bg-emerald-50 text-emerald-700",
    };
  }

  const labelClass =
    "mb-2 block text-[10px] font-semibold uppercase tracking-[0.15em] text-[#82796c]";

  return (
    <div className="min-h-screen space-y-7 bg-[#faf9f6] p-4 text-[#29251f] sm:p-7">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a17d43]">
            ELARVYN / INVENTORY
          </p>
          <h1 className="mt-2 font-serif text-3xl">Inventory Management</h1>
          <p className="mt-2 text-sm text-[#82796c]">
            Monitor product stock and manage inventory movements.
          </p>
        </div>

        <button
          onClick={loadInventory}
          disabled={loading}
          className="border border-[#dcd4c7] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider hover:border-[#a17d43] disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "↻ Refresh Inventory"}
        </button>
      </div>

      {/* ALERTS */}
      {error && (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: "Total Products",
            value: totalProducts,
            description: "Products in inventory",
          },
          {
            title: "Total Stock Units",
            value: totalStock,
            description: "Combined available quantity",
          },
          {
            title: "Low Stock",
            value: lowStock,
            description: "1–5 units remaining",
          },
          {
            title: "Out of Stock",
            value: outOfStock,
            description: "Products with zero stock",
          },
        ].map((card) => (
          <div
            key={card.title}
            className="border border-[#e9e4da] bg-white p-5"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#82796c]">
              {card.title}
            </p>
            <p className="mt-3 font-serif text-3xl">
              {loading ? "—" : card.value.toLocaleString("en-IN")}
            </p>
            <p className="mt-2 text-xs text-[#999083]">
              {card.description}
            </p>
          </div>
        ))}
      </div>

      {/* INVENTORY TABLE */}
      <section className="border border-[#e9e4da] bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-[#eee9e0] p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-serif text-xl">Product Stock</h2>
            <p className="mt-1 text-xs text-[#82796c]">
              {filteredProducts.length} products displayed
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product or SKU..."
              className="border border-[#e7e1d7] px-3 py-2.5 text-sm outline-none focus:border-[#a17d43] sm:w-64"
            />

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="border border-[#e7e1d7] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a17d43]"
            >
              <option value="all">All stock</option>
              <option value="in-stock">In stock</option>
              <option value="low-stock">Low stock</option>
              <option value="out-of-stock">Out of stock</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-[#faf9f6]">
              <tr className="text-[10px] uppercase tracking-[0.14em] text-[#82796c]">
                <th className="px-5 py-4 font-semibold">Product</th>
                <th className="px-5 py-4 font-semibold">SKU</th>
                <th className="px-5 py-4 font-semibold">Available Stock</th>
                <th className="px-5 py-4 font-semibold">Stock Status</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#eee9e0]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-[#82796c]">
                    Loading inventory...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-[#82796c]">
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const status = stockLabel(product.stock);

                  return (
                    <tr key={product.id} className="hover:bg-[#fcfbf9]">
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium">{product.name}</p>
                        <p className="mt-1 text-[10px] text-[#999083]">
                          Product ID: #{product.id}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-[#82796c]">
                        {product.sku || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-serif text-xl">
                          {Number(product.stock || 0)}
                        </span>
                        <span className="ml-2 text-xs text-[#999083]">
                          units
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`inline-block px-3 py-1.5 text-[10px] font-semibold ${status.className}`}>
                          {status.label}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openHistory(product)}
                            className="border border-[#e7e1d7] px-3 py-2 text-[10px] font-semibold uppercase tracking-wide hover:border-[#a17d43]"
                          >
                            History
                          </button>

                          <button
                            onClick={() => openAdjustment(product)}
                            className="bg-[#29251f] px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-white hover:bg-[#a17d43]"
                          >
                            Adjust Stock
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* STOCK ADJUSTMENT MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-lg border border-[#e9e4da] bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#eee9e0] p-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">
                  INVENTORY CONTROL
                </p>
                <h2 className="mt-2 font-serif text-2xl">Adjust Stock</h2>
                <p className="mt-1 text-sm text-[#82796c]">
                  {selectedProduct.name}
                </p>
              </div>

              <button
                onClick={closeAdjustment}
                className="text-2xl text-[#82796c] hover:text-black"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitAdjustment} className="space-y-5 p-5">
              <div className="bg-[#faf9f6] p-4">
                <p className={labelClass}>Current Available Stock</p>
                <p className="font-serif text-3xl">
                  {Number(selectedProduct.stock || 0)} units
                </p>
              </div>

              <div>
                <label className={labelClass}>Movement Type</label>
                <select
                  value={movementType}
                  onChange={(e) =>
                    setMovementType(e.target.value as MovementType)
                  }
                  className={inputClass}
                >
                  <option value="increase">Increase Stock (+)</option>
                  <option value="decrease">Decrease Stock (-)</option>
                  <option value="set">Set Exact Stock</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  {movementType === "set" ? "New Stock Quantity" : "Quantity"}
                </label>
                <input
                  type="number"
                  min={movementType === "set" ? 0 : 1}
                  step="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Reason / Notes</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={255}
                  rows={3}
                  placeholder="e.g. New stock received, damaged item, stock correction..."
                  className={inputClass}
                />
              </div>

              {error && (
                <p className="text-sm text-red-600">{error}</p>
              )}

              <div className="flex justify-end gap-3 border-t border-[#eee9e0] pt-4">
                <button
                  type="button"
                  onClick={closeAdjustment}
                  className="border border-[#e7e1d7] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#29251f] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#a17d43] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Update Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STOCK HISTORY MODAL */}
      {historyProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 max-h-[85vh] w-full max-w-3xl overflow-y-auto border border-[#e9e4da] bg-white shadow-2xl">
            <div className="sticky top-0 flex items-start justify-between border-b border-[#eee9e0] bg-white p-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">
                  INVENTORY RECORDS
                </p>
                <h2 className="mt-2 font-serif text-2xl">Stock History</h2>
                <p className="mt-1 text-sm text-[#82796c]">
                  {historyProduct.name}
                </p>
              </div>

              <button
                onClick={() => setHistoryProduct(null)}
                className="text-2xl text-[#82796c] hover:text-black"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {historyLoading ? (
              <p className="p-10 text-center text-sm text-[#82796c]">
                Loading stock history...
              </p>
            ) : history.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#82796c]">
                No stock movements recorded for this product yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">
                  <thead className="bg-[#faf9f6]">
                    <tr className="text-[10px] uppercase tracking-wider text-[#82796c]">
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Movement</th>
                      <th className="px-5 py-3">Quantity</th>
                      <th className="px-5 py-3">Previous</th>
                      <th className="px-5 py-3">New Stock</th>
                      <th className="px-5 py-3">Reason</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#eee9e0]">
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-[#82796c]">
                          {item.created_at
                            ? new Date(item.created_at).toLocaleString("en-IN")
                            : "—"}
                        </td>

                        <td className="px-5 py-4 text-xs font-semibold capitalize">
                          {item.movement_type}
                        </td>

                        <td className="px-5 py-4 text-sm">
                          {item.quantity}
                        </td>

                        <td className="px-5 py-4 text-sm">
                          {item.previous_stock}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold">
                          {item.new_stock}
                        </td>

                        <td className="max-w-[180px] px-5 py-4 text-xs text-[#82796c]">
                          {item.reason || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-[#eee9e0] p-5 text-right">
              <button
                onClick={() => setHistoryProduct(null)}
                className="bg-[#29251f] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

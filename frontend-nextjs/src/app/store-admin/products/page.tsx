"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  formatINR,
  STORE_ADMIN_API_BASE,
  storeAdminFetch,
} from "@/lib/store-admin/api";

type Product = {
  id: number;
  name: string;
  slug: string;
  sku: string;
  category?: string | null;
  material?: string | null;
  price: number | string;
  compare_at_price?: number | string | null;
  stock: number;
  featured_image?: string | null;
  status: "active" | "draft" | "inactive";
};

export default function StoreAdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await storeAdminFetch<{ data: Product[] }>(
        "/api/store-admin/products"
      );
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      const matchesStock =
        stockFilter === "all"
          ? true
          : stockFilter === "out"
          ? p.stock === 0
          : stockFilter === "low"
          ? p.stock > 0 && p.stock <= 5
          : p.stock > 5;
      return matchesSearch && matchesStatus && matchesStock;
    });
  }, [products, search, statusFilter, stockFilter]);

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            CATALOGUE MANAGEMENT
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Store Products</h1>
          <p className="mt-1 text-sm text-[#7a6d5f]">
            Manage fine jewellery pieces, pricing, specifications, and stock for your store.
          </p>
        </div>

        <Link
          href="/store-admin/products/new"
          className="bg-[#17120e] px-5 py-2.5 text-xs font-semibold tracking-[0.16em] text-[#e7d1a9] hover:bg-[#2a2018]"
        >
          + ADD PRODUCT
        </Link>
      </div>

      {/* FILTERS */}
      <div className="mb-6 grid gap-3 border border-[#e4dbce] bg-white p-4 sm:grid-cols-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product name, SKU, or category..."
          className="border border-[#e4dbce] px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        >
          <option value="all">All Stock Levels</option>
          <option value="in">In Stock (&gt; 5)</option>
          <option value="low">Low Stock (1–5)</option>
          <option value="out">Out of Stock (0)</option>
        </select>
      </div>

      {error && (
        <div className="mb-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING STORE PRODUCTS...
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center">
          <p className="font-serif text-xl text-[#241b14]">No products found</p>
          <p className="mt-1 text-sm text-[#8a7c6b]">
            Try adjusting your filters or add a new jewellery piece to your boutique.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">PRODUCT</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">CATEGORY</th>
                <th className="px-4 py-3">PRICE</th>
                <th className="px-4 py-3">STOCK</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-4 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#fcfaf6]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden border border-[#e6ddd0] bg-[#f6f1e9]">
                        {p.featured_image ? (
                          <img
                            src={`${STORE_ADMIN_API_BASE}/${p.featured_image.replace(/^\/+/, "")}`}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-sm text-[#b59766]">◇</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#241b14]">{p.name}</p>
                        <p className="truncate text-xs text-[#8a7c6b]">{p.material || "—"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#514638]">{p.sku}</td>
                  <td className="px-4 py-3 text-xs text-[#514638]">{p.category || "—"}</td>
                  <td className="px-4 py-3 font-medium text-[#241b14]">
                    {formatINR(p.price)}
                    {p.compare_at_price && (
                      <span className="ml-2 text-xs text-[#9b8d7c] line-through">
                        {formatINR(p.compare_at_price)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span
                      className={`inline-block px-2 py-0.5 font-semibold ${
                        p.stock === 0
                          ? "bg-red-50 text-red-700"
                          : p.stock <= 5
                          ? "bg-amber-50 text-amber-800"
                          : "bg-green-50 text-green-700"
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">{p.status}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/store-admin/products/${p.id}/edit`}
                      className="border border-[#d8cfc1] px-3 py-1.5 text-xs font-medium text-[#3b2f24] hover:border-[#a18455]"
                    >
                      Edit
                    </Link>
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

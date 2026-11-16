"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Product = {
  id: number;
  name: string;
  slug: string;
  sku: string;
  category: string | null;
  material: string | null;
  price: string | number;
  compare_at_price: string | number | null;
  stock: number;
  featured_image: string | null;
  status: "active" | "draft" | "inactive";
  is_featured: boolean | number;
};

type CsrfData = {
  name: string;
  hash: string;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

const currency = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/products`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to load products.");
      }

      setProducts(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // DELETE PRODUCT
  const handleDelete = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setError("");
    setMessage("");

    try {
      // Get fresh CSRF token
      const csrfResponse = await fetch(`${API_URL}/api/admin/csrf`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!csrfResponse.ok) {
        throw new Error("Unable to get security token.");
      }

      const csrfResult = await csrfResponse.json();
      const token: CsrfData = csrfResult.csrf;

      if (!token?.hash) {
        throw new Error("Security token is missing.");
      }

      // Delete request
      const response = await fetch(
        `${API_URL}/api/admin/products/${product.id}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRF-TOKEN": token.hash,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to delete product.");
      }

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      setMessage("Product deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Product deletion failed."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const term = search.toLowerCase();

      const matchesSearch =
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term) ||
        (product.category || "").toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "all" || product.status === statusFilter;

      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "low" && product.stock > 0 && product.stock <= 5) ||
        (stockFilter === "out" && product.stock === 0) ||
        (stockFilter === "available" && product.stock > 5);

      return matchesSearch && matchesStatus && matchesStock;
    });
  }, [products, search, statusFilter, stockFilter]);

  const activeCount = products.filter((p) => p.status === "active").length;

  const lowStockCount = products.filter(
    (p) => p.stock > 0 && p.stock <= 5
  ).length;

  const outOfStockCount = products.filter(
    (p) => p.stock === 0
  ).length;

  return (
    <div className="min-h-screen bg-[#f7f5f0] px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
      <div className="mx-auto max-w-[1500px]">

        {/* HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a17d43]">
              ELARVYN · INVENTORY MANAGEMENT
            </p>

            <h1 className="font-serif text-3xl text-[#29251f] sm:text-4xl">
              Products
            </h1>

            <p className="mt-2 text-sm text-[#89847b]">
              Manage your jewellery catalogue and product inventory.
            </p>
          </div>

          
          <Link
            href="/admin/products/new"
            className="group inline-flex items-center justify-center gap-3 border border-[#b08a4a] bg-[#b08a4a] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.18em] !text-white shadow-sm transition-all duration-300 hover:border-[#29251f] hover:bg-[#29251f] hover:shadow-lg"
          >
            <span className="text-xl font-light !text-white transition-transform duration-300 group-hover:rotate-90">
              +
            </span>
            <span className="!text-white">Add Product</span>
          </Link>

        </div>

        {/* SUMMARY CARDS */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Products", value: products.length, icon: "◇" },
            { label: "Active Products", value: activeCount, icon: "✓" },
            { label: "Low Stock", value: lowStockCount, icon: "!" },
            { label: "Out of Stock", value: outOfStockCount, icon: "○" },
          ].map((item) => (
            <div
              key={item.label}
              className="border border-[#e9e4da] bg-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#928b7f]">
                  {item.label}
                </p>

                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f6f1e7] text-lg text-[#a17d43]">
                  {item.icon}
                </span>
              </div>

              <p className="mt-4 font-serif text-3xl text-[#29251f]">
                {loading ? "—" : item.value}
              </p>
            </div>
          ))}
        </div>

        {/* PRODUCT TABLE */}
        <div className="border border-[#e9e4da] bg-white">

          <div className="flex flex-col gap-4 border-b border-[#eee9df] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-serif text-xl text-[#29251f]">
                All Products
              </h2>

              <p className="mt-1 text-xs text-[#928b7f]">
                {filteredProducts.length} products found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, SKU, category..."
                className="w-full border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm outline-none transition focus:border-[#a17d43] sm:w-64"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm outline-none focus:border-[#a17d43]"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="inactive">Inactive</option>
              </select>

              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                className="border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm outline-none focus:border-[#a17d43]"
              >
                <option value="all">All Stock</option>
                <option value="available">Available</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>
            </div>
          </div>

          {message && (
            <div className="m-5 border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div className="m-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{error}</p>
              <button
                onClick={loadProducts}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#eee9df] bg-[#faf9f6]">
                  {[
                    "Product",
                    "SKU",
                    "Category",
                    "Price",
                    "Stock",
                    "Status",
                    "Action",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#928b7f]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-sm text-[#928b7f]">
                      Loading products...
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <p className="font-serif text-xl text-[#29251f]">
                        No products found
                      </p>
                      <p className="mt-2 text-sm text-[#928b7f]">
                        Add your first jewellery product or change your filters.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-[#f0ede7] transition hover:bg-[#fcfbf8]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border border-[#eee9df] bg-[#f7f5f0]">
                            {product.featured_image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={
                                  product.featured_image.startsWith("http")
                                    ? product.featured_image
                                    : `${API_URL}/${product.featured_image.replace(/^\/+/, "")}`
                                }
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="font-serif text-xl text-[#b49a6b]">
                                E
                              </span>
                            )}
                          </div>

                          <div>
                            <p className="max-w-[220px] truncate text-sm font-medium text-[#29251f]">
                              {product.name}
                            </p>

                            <p className="mt-1 text-xs text-[#928b7f]">
                              {product.material || "Material not specified"}
                            </p>

                            {Boolean(product.is_featured) && (
                              <span className="mt-1 inline-block text-[9px] uppercase tracking-wider text-[#a17d43]">
                                Featured
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-xs text-[#625d54]">
                        {product.sku}
                      </td>

                      <td className="px-5 py-4 text-xs text-[#625d54]">
                        {product.category || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-[#29251f]">
                          {currency(product.price)}
                        </p>

                        {product.compare_at_price && (
                          <p className="mt-1 text-xs text-[#aaa398] line-through">
                            {currency(product.compare_at_price)}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`text-xs font-semibold ${
                            product.stock === 0
                              ? "text-red-600"
                              : product.stock <= 5
                                ? "text-amber-600"
                                : "text-[#4c7659]"
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                            product.status === "active"
                              ? "bg-[#edf4ed] text-[#4c7659]"
                              : product.status === "draft"
                                ? "bg-[#f5f0e5] text-[#a17d43]"
                                : "bg-[#f1eeee] text-[#77716b]"
                          }`}
                        >
                          {product.status}
                        </span>
                      </td>

                      {/* EDIT + DELETE */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-4">
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="text-xs font-semibold uppercase tracking-wider text-[#a17d43] hover:text-[#29251f]"
                          >
                            Edit →
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            disabled={deletingId === product.id}
                            className="text-xs font-semibold uppercase tracking-wider text-red-600 transition hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId === product.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-[#eee9df] px-5 py-4 text-xs text-[#928b7f] sm:flex-row">
            <span>
              Showing {filteredProducts.length} of {products.length} products
            </span>

            <button
              onClick={loadProducts}
              className="font-semibold uppercase tracking-wider text-[#a17d43] hover:text-[#29251f]"
            >
              ↻ Refresh Products
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-[10px] uppercase tracking-[0.2em] text-[#aaa398]">
          ELARVYN · Fine Jewellery House
        </p>
      </div>
    </div>
  );
}

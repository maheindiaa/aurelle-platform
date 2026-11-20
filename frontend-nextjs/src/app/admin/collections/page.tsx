"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").replace(/\/$/, "");

type Product = {
  id: number;
  name: string;
  sku?: string;
  price?: number | string;
  featured_image?: string | null;
};

type Collection = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  status: "active" | "inactive";
  sort_order: number;
  products?: Product[];
};

type ApiResult<T> = {
  status: string;
  message?: string;
  data?: T;
  errors?: Record<string, string>;
  total?: number;
};

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  image: "",
  status: "active" as "active" | "inactive",
  sort_order: "0",
};

async function getCsrfToken() {
  const response = await fetch(`${API}/api/admin/csrf`, {
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const result = await response.json();
  const token = result?.csrf?.hash;

  if (!response.ok || !token) {
    throw new Error("Unable to get security token. Please refresh and login again.");
  }

  return token as string;
}

async function apiRequest<T>(path: string, options: RequestInit = {}) {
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
    throw new Error("Your admin session has expired.");
  }

  const result = (await response.json()) as ApiResult<T>;

  if (!response.ok || result.status !== "success") {
    const validationMessage = result.errors
      ? Object.values(result.errors).join(" ")
      : "";
    throw new Error(result.message || validationMessage || "Request failed.");
  }

  return result;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [collectionResult, productResult] = await Promise.all([
        apiRequest<Collection[]>("/api/admin/collections"),
        apiRequest<Product[]>("/api/admin/products"),
      ]);

      setCollections(collectionResult.data || []);
      setProducts(productResult.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load collections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredCollections = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return collections;

    return collections.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        item.slug.toLowerCase().includes(term)
    );
  }, [collections, search]);

  const filteredProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase();
    if (!term) return products;

    return products.filter(
      (item) =>
        item.name.toLowerCase().includes(term) ||
        (item.sku || "").toLowerCase().includes(term)
    );
  }, [products, productSearch]);

  const activeCount = collections.filter((item) => item.status === "active").length;
  const inactiveCount = collections.length - activeCount;

  function resetForm() {
    setForm(emptyForm);
    setSelectedProducts([]);
    setEditingId(null);
    setProductSearch("");
    setShowForm(false);
  }

  function updateName(value: string) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: editingId ? current.slug : slugify(value),
    }));
  }

  function toggleProduct(id: number) {
    setSelectedProducts((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  async function editCollection(item: Collection) {
    setError("");
    setNotice("");

    try {
      const result = await apiRequest<Collection>(`/api/admin/collections/${item.id}`);
      const collection = result.data || item;

      setEditingId(item.id);
      setForm({
        name: collection.name || "",
        slug: collection.slug || "",
        description: collection.description || "",
        image: collection.image || "",
        status: collection.status || "active",
        sort_order: String(collection.sort_order ?? 0),
      });
      setSelectedProducts((collection.products || []).map((product) => product.id));
      setShowForm(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to open collection.");
    }
  }

  async function saveCollection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const csrf = await getCsrfToken();
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || slugify(form.name),
        description: form.description.trim(),
        image: form.image.trim(),
        status: form.status,
        sort_order: Number(form.sort_order) || 0,
        product_ids: selectedProducts,
      };

      const result = await fetch(
        `${API}/api/admin/collections${editingId ? `/${editingId}` : ""}`,
        {
          method: editingId ? "PUT" : "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": csrf,
          },
          body: JSON.stringify(payload),
        }
      );

      if (result.status === 401 || result.status === 403) {
        window.location.href = "/admin/login";
        return;
      }

      const response = await result.json();

      if (!result.ok || response.status !== "success") {
        const message = response.errors
          ? Object.values(response.errors).join(" ")
          : response.message;
        throw new Error(message || "Unable to save collection.");
      }

      setNotice(editingId ? "Collection updated successfully." : "Collection created successfully.");
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save collection.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCollection(item: Collection) {
    if (!window.confirm(`Delete collection "${item.name}"?`)) return;

    setError("");
    setNotice("");

    try {
      const csrf = await getCsrfToken();
      const response = await fetch(`${API}/api/admin/collections/${item.id}`, {
        method: "DELETE",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-CSRF-TOKEN": csrf,
        },
      });

      if (response.status === 401 || response.status === 403) {
        window.location.href = "/admin/login";
        return;
      }

      const result = await response.json();
      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to delete collection.");
      }

      setNotice("Collection deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete collection.");
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f4ee] px-5 py-8 text-[#211a13] md:px-9 lg:px-12">
      <div className="mx-auto max-w-[1450px]">
        <header className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#a47a3d]">
              ELARVYN · Catalogue Management
            </p>
            <h1 className="font-serif text-3xl md:text-4xl">Collections</h1>
            <p className="mt-2 text-sm text-[#81766a]">
              Curate jewellery edits and organise products into collections.
            </p>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="group inline-flex items-center gap-2 bg-[#b58b48] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-white transition hover:bg-[#96713a]"
          >
            <span className="inline-block text-base transition-transform duration-500 group-hover:rotate-180">+</span>
             Create Collection
          </button>
        </header>

        {error && (
          <div className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-5 border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {notice}
          </div>
        )}

        <section className="mb-7 grid gap-4 sm:grid-cols-3">
          {[
            ["Total Collections", collections.length],
            ["Active Collections", activeCount],
            ["Inactive Collections", inactiveCount],
          ].map(([label, value]) => (
            <div key={String(label)} className="border border-[#e8dfd2] bg-white p-5">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-[#9a8975]">
                {label}
              </p>
              <p className="mt-3 font-serif text-3xl">{value}</p>
            </div>
          ))}
        </section>

        {showForm && (
          <form
            onSubmit={saveCollection}
            className="mb-8 border border-[#e7ddcf] bg-white p-5 md:p-7"
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#eee7dd] pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#a47a3d]">
                  Collection details
                </p>
                <h2 className="mt-1 font-serif text-2xl">
                  {editingId ? "Edit Collection" : "Create Collection"}
                </h2>
              </div>
              <button type="button" onClick={resetForm} className="text-sm text-[#887b6d] hover:text-black">
                Close ✕
              </button>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <label className="text-xs font-medium text-[#6e6255]">
                Collection name *
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={form.name}
                  onChange={(event) => updateName(event.target.value)}
                  placeholder="e.g. Bridal Collection"
                  className="mt-2 w-full border border-[#e5dbcd] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#b38a4a]"
                />
              </label>

              <label className="text-xs font-medium text-[#6e6255]">
                URL slug *
                <input
                  required
                  minLength={2}
                  maxLength={180}
                  value={form.slug}
                  onChange={(event) => setForm({ ...form, slug: slugify(event.target.value) })}
                  placeholder="bridal-collection"
                  className="mt-2 w-full border border-[#e5dbcd] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#b38a4a]"
                />
              </label>

              <label className="text-xs font-medium text-[#6e6255] md:col-span-2">
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Describe this collection..."
                  className="mt-2 w-full border border-[#e5dbcd] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#b38a4a]"
                />
              </label>

              <label className="text-xs font-medium text-[#6e6255] md:col-span-2">
                Collection image URL / path
                <input
                  value={form.image}
                  onChange={(event) => setForm({ ...form, image: event.target.value })}
                  placeholder="https://... or uploads/collections/image.webp"
                  className="mt-2 w-full border border-[#e5dbcd] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#b38a4a]"
                />
                <span className="mt-1 block text-[11px] font-normal text-[#9a8e80]">
                  Current API stores an image path or URL. File upload will be connected after adding its backend endpoint.
                </span>
              </label>

              <label className="text-xs font-medium text-[#6e6255]">
                Status
                <select
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value as "active" | "inactive" })}
                  className="mt-2 w-full border border-[#e5dbcd] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#b38a4a]"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>

              <label className="text-xs font-medium text-[#6e6255]">
                Sort order
                <input
                  type="number"
                  min="0"
                  value={form.sort_order}
                  onChange={(event) => setForm({ ...form, sort_order: event.target.value })}
                  className="mt-2 w-full border border-[#e5dbcd] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#b38a4a]"
                />
              </label>
            </div>

            <div className="mt-7 border-t border-[#eee7dd] pt-6">
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-serif text-xl">Assign Products</h3>
                  <p className="mt-1 text-xs text-[#8a7d70]">
                    Select products to include in this collection.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#a47a3d]">
                  {selectedProducts.length} selected
                </span>
              </div>

              <input
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                placeholder="Search products by name or SKU..."
                className="mb-4 w-full border border-[#e5dbcd] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#b38a4a] md:max-w-md"
              />

              <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => (
                  <label
                    key={product.id}
                    className={`flex cursor-pointer items-center gap-3 border p-3 transition ${
                      selectedProducts.includes(product.id)
                        ? "border-[#b38a4a] bg-[#faf6ee]"
                        : "border-[#eee7dd] hover:border-[#cbb58f]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedProducts.includes(product.id)}
                      onChange={() => toggleProduct(product.id)}
                      className="accent-[#a47a3d]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{product.name}</p>
                      <p className="mt-1 text-[10px] text-[#918475]">
                        {product.sku || `Product #${product.id}`}
                      </p>
                    </div>
                  </label>
                ))}
                {filteredProducts.length === 0 && (
                  <p className="py-5 text-sm text-[#918475]">No products found.</p>
                )}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-[#eee7dd] pt-5">
              <button
                type="button"
                onClick={resetForm}
                className="border border-[#d9cdbb] px-6 py-3 text-xs font-semibold tracking-wider text-[#65594b] transition hover:bg-[#faf7f1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#b38a4a] px-7 py-3 text-xs font-semibold tracking-wider text-white transition hover:bg-[#96703a] disabled:opacity-60"
              >
                {saving ? "Saving..." : editingId ? "Update Collection" : "Save Collection"}
              </button>
            </div>
          </form>
        )}

        <section className="border border-[#e7ddcf] bg-white">
          <div className="flex flex-col justify-between gap-4 border-b border-[#eee7dd] p-5 md:flex-row md:items-center">
            <div>
              <h2 className="font-serif text-xl">All Collections</h2>
              <p className="mt-1 text-xs text-[#928577]">
                {filteredCollections.length} collection(s) found
              </p>
            </div>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search collections..."
              className="w-full border border-[#e5dbcd] px-4 py-2.5 text-sm outline-none focus:border-[#b38a4a] md:max-w-xs"
            />
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-[#8a7d70]">Loading collections...</div>
          ) : filteredCollections.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-serif text-xl">No collections yet</p>
              <p className="mt-2 text-sm text-[#928577]">Create your first ELARVYN collection.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-[#faf8f4] text-[10px] uppercase tracking-[0.15em] text-[#8e806f]">
                  <tr>
                    <th className="px-5 py-4">Collection</th>
                    <th className="px-5 py-4">Slug</th>
                    <th className="px-5 py-4">Products</th>
                    <th className="px-5 py-4">Order</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCollections.map((item) => (
                    <tr key={item.id} className="border-t border-[#f0eae1] hover:bg-[#fdfbf7]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {item.image ? (
                            <img
                              src={item.image.startsWith("http") ? item.image : `${API}/${item.image.replace(/^\/+/, "")}`}
                              alt={item.name}
                              className="h-12 w-12 border border-[#eee5d9] object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center bg-[#f5f0e7] font-serif text-lg text-[#b38a4a]">
                              {item.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold">{item.name}</p>
                            <p className="mt-1 text-[10px] text-[#9a8e80]">ID: {item.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#7c7062]">{item.slug}</td>
                      <td className="px-5 py-4 text-sm">{item.products?.length ?? "—"}</td>
                      <td className="px-5 py-4 text-sm">{item.sort_order}</td>
                      <td className="px-5 py-4">
                        <span
                        className={`inline-block px-2.5 py-1 text-[10px] font-semibold capitalize ${
                          item.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-[#f2eee8] text-[#82766a]"
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex justify-end gap-4 text-xs font-semibold">
                          <button
                            onClick={() => void editCollection(item)}
                            className="text-[#9b743d] transition hover:underline"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => void deleteCollection(item)}
                            className="text-red-600 transition hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee7dd] px-5 py-4 text-[10px] text-[#958878]">
            <span>ELARVYN · Fine Jewellery House</span>
            <button onClick={() => void loadData()} className="font-semibold tracking-wider text-[#a47a3d] transition hover:underline">
              ↻ Refresh Collections
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

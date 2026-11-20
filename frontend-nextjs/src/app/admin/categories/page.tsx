
"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

type Category = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  status: "active" | "inactive";
  sort_order: number;
};

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
  status: "active" | "inactive";
  sort_order: string;
};

const emptyForm: CategoryForm = {
  name: "",
  slug: "",
  description: "",
  status: "active",
  sort_order: "0",
};

const inputClass =
  "mt-2 w-full border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm text-[#29251f] outline-none transition focus:border-[#a17d43]";

const labelClass = "block text-xs font-medium text-[#625d54]";

export default function CategoriesPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/admin/categories`, {
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (response.status === 401 || response.status === 403) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to load categories.");
      }

      setCategories(result.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const query = search.toLowerCase().trim();

    return categories.filter((category) =>
      [category.name, category.slug, category.description || ""]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [categories, search]);

  const activeCount = categories.filter(
    (item) => item.status === "active"
  ).length;

  const inactiveCount = categories.length - activeCount;

  function updateField<K extends keyof CategoryForm>(
    field: K,
    value: CategoryForm[K]
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  function editCategory(category: Category) {
    setEditingId(category.id);
    setShowForm(true);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description || "",
      status: category.status,
      sort_order: String(category.sort_order ?? 0),
    });
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function makeSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function getCsrfToken(): Promise<string> {
    const response = await fetch(`${API}/api/admin/csrf`, {
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    const result = await response.json();
    const token = result?.csrf?.hash;

    if (!response.ok || !token) {
      throw new Error("Could not get security token. Refresh and try again.");
    }

    return token;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const token = await getCsrfToken();

      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || null,
        status: form.status,
        sort_order: Number(form.sort_order) || 0,
      };

      const response = await fetch(
        editingId
          ? `${API}/api/admin/categories/${editingId}`
          : `${API}/api/admin/categories`,
        {
          method: editingId ? "PUT" : "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": token,
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        const validationErrors = result.errors
          ? Object.values(result.errors).join(" ")
          : "";

        throw new Error(
          validationErrors || result.message || "Unable to save category."
        );
      }

      setMessage(result.message || "Category saved successfully.");
      resetForm();
      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: Category) {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;

    setError("");
    setMessage("");

    try {
      const token = await getCsrfToken();

      const response = await fetch(
        `${API}/api/admin/categories/${category.id}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRF-TOKEN": token,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to delete category.");
      }

      setMessage(result.message || "Category deleted successfully.");

      if (editingId === category.id) resetForm();

      await loadCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f5f0] px-5 py-8 text-[#29251f] lg:px-10">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
                <p className="text-[10px] tracking-[0.3em] text-[#a17d43]">
                ELARVYN · CATALOGUE
                </p>

                <h1 className="mt-2 font-serif text-3xl">
                Categories
                </h1>

                <p className="mt-2 text-sm text-[#827b70]">
                Organise your fine jewellery collection.
                </p>
            </div>

            {!showForm && (
                <button
                type="button"
                onClick={() => {
                    resetForm();
                    setShowForm(true);
                }}
                className="group inline-flex items-center gap-2 bg-[#b58b48] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-white transition hover:bg-[#96713a]"
                >
                <span className="inline-block text-base transition-transform duration-500 group-hover:rotate-180">
                  +
                </span>
                ADD CATEGORY
                </button>
            )}

            {showForm && (
                <button
                type="button"
                onClick={resetForm}
                className="border border-[#e5e0d6] px-6 py-3 text-xs font-semibold tracking-widest text-[#625d54] transition hover:border-[#a17d43] hover:text-[#a17d43]"
                >
                CLOSE FORM
                </button>
            )}
        </div>

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Total Categories", value: categories.length },
            { label: "Active Categories", value: activeCount },
            { label: "Inactive Categories", value: inactiveCount },
          ].map((item) => (
            <div
              key={item.label}
              className="border border-[#e8e1d5] bg-white p-5"
            >
              <p className="text-xs text-[#81796e]">{item.label}</p>
              <p className="mt-3 font-serif text-3xl">{item.value}</p>
            </div>
          ))}
        </div>

        {message && (
          <div className="mb-5 border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {showForm && (

        <div className="mb-8 border border-[#e8e1d5] bg-white p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-serif text-xl">
              {editingId ? "Edit Category" : "Add New Category"}
            </h2>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-[#92713e] underline"
              >
                Cancel Editing
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              <div>
                <label className={labelClass}>Category Name *</label>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((current) => ({
                      ...current,
                      name,
                      slug: editingId ? current.slug : makeSlug(name),
                    }));
                  }}
                  className={inputClass}
                  placeholder="e.g. Rings"
                />
              </div>

              <div>
                <label className={labelClass}>Category Slug *</label>
                <input
                  required
                  minLength={2}
                  maxLength={180}
                  value={form.slug}
                  onChange={(e) => updateField("slug", makeSlug(e.target.value))}
                  className={inputClass}
                  placeholder="e.g. rings"
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  className={inputClass}
                  placeholder="Describe this jewellery category..."
                />
              </div>

              <div>
                <label className={labelClass}>Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    updateField("status", e.target.value as CategoryForm["status"])
                  }
                  className={inputClass}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Sort Order</label>
                <input
                  type="number"
                  min="0"
                  value={form.sort_order}
                  onChange={(e) => updateField("sort_order", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="bg-[#211a14] px-7 py-3 text-xs font-semibold tracking-widest text-white transition hover:bg-[#92713e] disabled:opacity-50"
              >
                {saving
                  ? "SAVING..."
                  : editingId
                    ? "UPDATE CATEGORY"
                    : "SAVE CATEGORY"}
              </button>
            </div>
          </form>
        </div>
        )}

        <div className="border border-[#e8e1d5] bg-white">
          <div className="flex flex-col gap-4 border-b border-[#eee9df] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-serif text-xl">All Categories</h2>
              <p className="mt-1 text-xs text-[#8a8276]">
                Manage your jewellery catalogue.
              </p>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full border border-[#e5e0d6] px-4 py-3 text-sm outline-none focus:border-[#a17d43] sm:max-w-xs"
            />
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-[#927d64]">
              Loading categories...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-serif text-xl">No categories found</p>
              <p className="mt-2 text-sm text-[#8a8276]">
                Click the Add Category button to create your first jewellery category.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#faf9f6] text-[10px] uppercase tracking-widest text-[#81796e]">
                  <tr>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Slug</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Order</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCategories.map((category) => (
                    <tr
                      key={category.id}
                      className="border-t border-[#eee9df]"
                    >
                      <td className="px-6 py-5 font-medium">
                        {category.name}
                      </td>
                      <td className="px-6 py-5 text-[#827b70]">
                        {category.slug}
                      </td>
                      <td className="px-6 py-5">
                        <span
                          className={
                            category.status === "active"
                              ? "text-green-700"
                              : "text-[#92713e]"
                          }
                        >
                          {category.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        {category.sort_order}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-4">
                          <button
                            type="button"
                            onClick={() => editCategory(category)}
                            className="text-xs text-[#92713e] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCategory(category)}
                            className="text-xs text-red-700 hover:underline"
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
        </div>

      </div>
    </div>
  );
}

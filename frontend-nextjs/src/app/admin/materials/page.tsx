"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").replace(/\/$/, "");

type Material = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  status: "active" | "inactive";
  sort_order: number;
};

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  status: "active" as "active" | "inactive",
  sort_order: "0",
};

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/admin/materials`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to load materials.");
      }

      setMaterials(result.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  const filteredMaterials = useMemo(() => {
    const query = search.toLowerCase().trim();

    return materials.filter((material) =>
      [material.name, material.slug, material.description || ""]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [materials, search]);

  const activeCount = materials.filter((item) => item.status === "active").length;
  const inactiveCount = materials.length - activeCount;

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  function editMaterial(material: Material) {
    setEditingId(material.id);
    setShowForm(true);
    setForm({
      name: material.name,
      slug: material.slug,
      description: material.description || "",
      status: material.status,
      sort_order: String(material.sort_order ?? 0),
    });

    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  
  async function getCsrfToken(): Promise<string> {
    const response = await fetch(`${API}/api/admin/csrf`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    const result = await response.json();

    const token = result?.csrf?.hash;

    if (
      !response.ok ||
      result.status !== "success" ||
      typeof token !== "string" ||
      !token
    ) {
      throw new Error(
        "Could not get security token. Please refresh and try again."
      );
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

      const url = editingId
        ? `${API}/api/admin/materials/${editingId}`
        : `${API}/api/admin/materials`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": token,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        const validationErrors = result.errors
          ? Object.values(result.errors).join(" ")
          : "";

        throw new Error(
          validationErrors || result.message || "Unable to save material."
        );
      }

      setMessage(result.message || "Material saved successfully.");
      resetForm();
      await loadMaterials();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteMaterial(material: Material) {
    const confirmed = window.confirm(
      `Delete "${material.name}"? This material will no longer appear in the active material list.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const token = await getCsrfToken();

      const response = await fetch(
        `${API}/api/admin/materials/${material.id}`,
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
        throw new Error(result.message || "Unable to delete material.");
      }

      setMessage(result.message || "Material deleted successfully.");

      if (editingId === material.id) resetForm();

      await loadMaterials();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f5f0] px-4 py-7 text-[#29251f] sm:px-7 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#a17c42]">
              ELARVYN · Product Configuration
            </p>
            <h1 className="mt-3 font-serif text-3xl tracking-wide sm:text-4xl">
              Material Management
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#81796e]">
              Manage the materials and finishes available for your jewellery products.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={loadMaterials}
              className="rounded-lg border border-[#d8cbb6] px-5 py-2.5 text-sm transition hover:bg-white"
            >
              ↻ Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                setForm(emptyForm);
                setEditingId(null);
                setError("");
                setMessage("");
                setShowForm(true);
              }}
              className="group inline-flex items-center gap-2 bg-[#b58b48] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-white transition hover:bg-[#96713a]"
            >
              <span className="inline-block text-base transition-transform duration-500 group-hover:rotate-180">
                + 
              </span>
              Add Material
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#e7dfd2] bg-white p-5">
            <p className="text-xs uppercase tracking-widest text-[#948979]">Total Materials</p>
            <p className="mt-3 font-serif text-3xl">{materials.length}</p>
          </div>

          <div className="rounded-xl border border-[#e7dfd2] bg-white p-5">
            <p className="text-xs uppercase tracking-widest text-[#948979]">Active</p>
            <p className="mt-3 font-serif text-3xl text-[#627b57]">{activeCount}</p>
          </div>

          <div className="rounded-xl border border-[#e7dfd2] bg-white p-5">
            <p className="text-xs uppercase tracking-widest text-[#948979]">Inactive</p>
            <p className="mt-3 font-serif text-3xl text-[#9b755b]">{inactiveCount}</p>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {message}
          </div>
        )}

        {/* Add / Edit Form */}
        {showForm && (
        <section className="rounded-xl border border-[#e7dfd2] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#a17c42]">
                {editingId ? "Update Material" : "Create New"}
              </p>
              <h2 className="mt-2 font-serif text-2xl">
                {editingId ? "Edit Material" : "Add Material"}
              </h2>
            </div>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-[#d8cbb6] px-5 py-2.5 text-sm transition hover:bg-[#f8f5ef]"
            >
              Close Form
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">Material Name *</label>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setForm((current) => ({
                      ...current,
                      name,
                      slug: editingId ? current.slug : makeSlug(name),
                    }));
                  }}
                  placeholder="e.g. 18K Gold"
                  className="w-full rounded-lg border border-[#ddd4c6] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#aa8754]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Slug *</label>
                <input
                  required
                  minLength={2}
                  maxLength={180}
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, slug: makeSlug(event.target.value) }))
                  }
                  placeholder="18k-gold"
                  className="w-full rounded-lg border border-[#ddd4c6] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#aa8754]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Status</label>
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.value as "active" | "inactive",
                    }))
                  }
                  className="w-full rounded-lg border border-[#ddd4c6] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#aa8754]"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Sort Order</label>
                <input
                  type="number"
                  min="0"
                  value={form.sort_order}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, sort_order: event.target.value }))
                  }
                  className="w-full rounded-lg border border-[#ddd4c6] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#aa8754]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Description</label>
              <textarea
                rows={3}
                maxLength={2000}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                placeholder="Optional material description..."
                className="w-full resize-y rounded-lg border border-[#ddd4c6] bg-[#fdfcf9] px-4 py-3 text-sm outline-none focus:border-[#aa8754]"
              />
            </div>

            <div className="flex flex-wrap gap-3 border-t border-[#eee8df] pt-5">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#30291f] px-7 py-3 text-sm font-medium text-white transition hover:bg-[#514331] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : editingId ? "Update Material" : "Save Material"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-[#d8cbb6] px-7 py-3 text-sm transition hover:bg-[#f8f5ef]"
              >
                Clear
              </button>
            </div>
          </form>
        </section>
        )}

        {/* Material List */}
        <section className="overflow-hidden rounded-xl border border-[#e7dfd2] bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-[#eee8df] p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#a17c42]">Master List</p>
              <h2 className="mt-2 font-serif text-2xl">All Materials</h2>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search materials..."
              className="w-full rounded-lg border border-[#ddd4c6] px-4 py-2.5 text-sm outline-none focus:border-[#aa8754] sm:max-w-xs"
            />
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-[#8a8175]">
              Loading materials...
            </div>
          ) : filteredMaterials.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-serif text-xl">No materials found</p>
              <p className="mt-2 text-sm text-[#8a8175]">
                {showForm
                  ? "Save your first material using the form above."
                  : "Click + Add Material to create your first material."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#f8f5ef] text-xs uppercase tracking-wider text-[#827969]">
                  <tr>
                    <th className="px-6 py-4 font-medium">Material</th>
                    <th className="px-6 py-4 font-medium">Slug</th>
                    <th className="px-6 py-4 font-medium">Sort Order</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                    <th className="px-6 py-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#eee8df]">
                  {filteredMaterials.map((material) => (
                    <tr key={material.id} className="transition hover:bg-[#fdfcf9]">
                      <td className="px-6 py-5">
                        <p className="font-medium text-[#332c23]">{material.name}</p>
                        {material.description && (
                          <p className="mt-1 max-w-xs truncate text-xs text-[#948979]">
                            {material.description}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-5 text-[#81796e]">{material.slug}</td>
                      <td className="px-6 py-5">{material.sort_order}</td>

                      <td className="px-6 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            material.status === "active"
                              ? "bg-[#edf3e9] text-[#55734c]"
                              : "bg-[#f3eee8] text-[#92765b]"
                          }`}
                        >
                          {material.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-4">
                          <button
                            type="button"
                            onClick={() => editMaterial(material)}
                            className="font-medium text-[#967341] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMaterial(material)}
                            className="font-medium text-red-600 hover:underline"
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
        </section>

      </div>
    </div>
  );
}

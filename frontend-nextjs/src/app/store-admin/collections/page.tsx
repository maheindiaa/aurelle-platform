"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { storeAdminFetch } from "@/lib/store-admin/api";

type Collection = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  status: string;
  product_count?: number;
};

export default function StoreAdminCollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await storeAdminFetch<{ data: Collection[] }>(
        "/api/store-admin/collections"
      );
      setCollections(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load collections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await storeAdminFetch("/api/store-admin/collections", {
        method: "POST",
        requireCsrf: true,
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim() || undefined,
          status: "active",
        }),
      });
      setName("");
      setSlug("");
      setDescription("");
      setNotice("Collection added to your store.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create collection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7">
        <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
          CATALOGUE / COLLECTIONS
        </p>
        <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Store Collections</h1>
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

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleCreate}
          className="border border-[#e4dbce] bg-white p-6 lg:col-span-1"
        >
          <h2 className="font-serif text-xl text-[#241b14]">Add Collection</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Name *</label>
              <input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "")
                  );
                }}
                className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Slug *</label>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-[#17120e] py-2.5 text-xs font-semibold tracking-wider text-[#e7d1a9]"
            >
              {saving ? "SAVING..." : "CREATE COLLECTION"}
            </button>
          </div>
        </form>

        <div className="border border-[#e4dbce] bg-white lg:col-span-2">
          {loading ? (
            <p className="p-8 text-center text-xs tracking-widest text-[#8a7c6b]">
              LOADING...
            </p>
          ) : collections.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#8a7c6b]">
              No collections configured for your store yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
                  <tr>
                    <th className="px-4 py-3">COLLECTION</th>
                    <th className="px-4 py-3">SLUG</th>
                    <th className="px-4 py-3">PRODUCTS</th>
                    <th className="px-4 py-3">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee7dd]">
                  {collections.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-medium text-[#241b14]">{c.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#6e6255]">
                        {c.slug}
                      </td>
                      <td className="px-4 py-3 text-xs">{c.product_count ?? 0}</td>
                      <td className="px-4 py-3 text-xs capitalize">{c.status}</td>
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

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import JewelleryProductFields, {
  type JewelleryCataloguePayload,
} from "@/components/admin/products/JewelleryProductFields";
import { storeAdminFetch } from "@/lib/store-admin/api";

type MetaItem = { id: number; name: string; slug: string };

export default function StoreAdminNewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<MetaItem[]>([]);
  const [collections, setCollections] = useState<MetaItem[]>([]);
  const [materials, setMaterials] = useState<MetaItem[]>([]);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [material, setMaterial] = useState("");
  const [gender, setGender] = useState("unisex");
  const [price, setPrice] = useState("");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [status, setStatus] = useState("active");
  const [isFeatured, setIsFeatured] = useState(false);
  const [selectedMaterials, setSelectedMaterials] = useState<number[]>([]);
  const [selectedCollections, setSelectedCollections] = useState<number[]>([]);
  const [featuredImage, setFeaturedImage] = useState<File | null>(null);

  const [catalogue, setCatalogue] = useState<JewelleryCataloguePayload>({
    variants: [],
    specifications: {
      metal_type: "",
      gross_weight: "",
      net_weight: "",
      stone_type: "",
      stone_weight_carat: "",
      diamond_cut: "",
      diamond_clarity: "",
      diamond_color: "",
      dimensions: "",
      certification: "",
      care_instructions: "",
      additional_specs: "",
    },
    media: { images: [], videoFile: null, videoUrl: "" },
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    storeAdminFetch<{
      categories: MetaItem[];
      collections: MetaItem[];
      materials: MetaItem[];
    }>("/api/store-admin/products/meta")
      .then((res) => {
        setCategories(res.categories || []);
        setCollections(res.collections || []);
        setMaterials(res.materials || []);
      })
      .catch(() => {});
  }, []);

  const handleCatalogueChange = useCallback((val: JewelleryCataloguePayload) => {
    setCatalogue(val);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const fd = new FormData();
      fd.append("name", name.trim());
      fd.append(
        "slug",
        (slug || name)
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/^-|-$/g, "")
      );
      fd.append("sku", sku.trim());
      fd.append("description", description.trim());
      fd.append("category", category);
      fd.append("material", material);
      fd.append("gender", gender);
      fd.append("price", price);
      if (compareAtPrice) fd.append("compare_at_price", compareAtPrice);
      fd.append("stock", stock || "0");
      fd.append("status", status);
      fd.append("is_featured", isFeatured ? "1" : "0");
      fd.append("material_ids", JSON.stringify(selectedMaterials));
      fd.append("collection_ids", JSON.stringify(selectedCollections));
      fd.append("specifications", JSON.stringify(catalogue.specifications));
      fd.append(
        "variants",
        JSON.stringify(catalogue.variants.filter((v) => v.sku.trim() !== ""))
      );
      if (featuredImage) {
        fd.append("featured_image", featuredImage);
      }

      const created = await storeAdminFetch<{ id: number }>(
        "/api/store-admin/products",
        {
          method: "POST",
          requireCsrf: true,
          body: fd,
        }
      );

      // Upload additional gallery images if selected
      if (created.id && catalogue.media.images.length > 0) {
        const mediaFd = new FormData();
        catalogue.media.images.forEach((img) => mediaFd.append("images[]", img));
        await storeAdminFetch(
          `/api/store-admin/products/${created.id}/media/images`,
          {
            method: "POST",
            requireCsrf: true,
            body: mediaFd,
          }
        );
      }

      router.push("/store-admin/products");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            CATALOGUE / NEW PIECE
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Add Product</h1>
        </div>
        <Link
          href="/store-admin/products"
          className="border border-[#d8cfc1] bg-white px-4 py-2 text-xs text-[#514638]"
        >
          ← Back to Products
        </Link>
      </div>

      {error && (
        <div className="mb-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="border border-[#e4dbce] bg-white p-6">
          <h2 className="font-serif text-xl text-[#241b14]">Core Product Details</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">
                Product Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slug) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, "")
                    );
                  }
                }}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">Slug *</label>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">SKU *</label>
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. ELA-RING-101"
                className="w-full border border-[#e4dbce] px-3 py-2.5 font-mono text-sm outline-none focus:border-[#a18455]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">Category</label>
              <input
                list="store-categories-list"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Rings, Necklaces, Earrings..."
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
              <datalist id="store-categories-list">
                {categories.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">
                Primary Metal / Material
              </label>
              <input
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g. 18K Yellow Gold & Diamonds"
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full border border-[#e4dbce] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              >
                <option value="unisex">Unisex</option>
                <option value="for_her">For Her</option>
                <option value="for_him">For Him</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">
                Price (INR) *
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">
                Compare-at Price (INR)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">
                Stock Quantity
              </label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-[#e4dbce] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6e6255]">
                Featured Image
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFeaturedImage(e.target.files?.[0] || null)}
                className="w-full border border-[#e4dbce] px-3 py-2 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-5">
              <input
                id="store-prod-featured"
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <label htmlFor="store-prod-featured" className="text-sm text-[#3a3026]">
                Featured Product
              </label>
            </div>
          </div>

          {(collections.length > 0 || materials.length > 0) && (
            <div className="mt-6 grid gap-5 border-t border-[#eee7dd] pt-5 sm:grid-cols-2">
              {collections.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wider text-[#6e6255]">
                    COLLECTIONS
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {collections.map((c) => {
                      const active = selectedCollections.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            setSelectedCollections((prev) =>
                              active ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                            )
                          }
                          className={`border px-3 py-1.5 text-xs ${
                            active
                              ? "border-[#17120e] bg-[#17120e] text-[#e7d1a9]"
                              : "border-[#e4dbce] bg-white text-[#514638]"
                          }`}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {materials.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wider text-[#6e6255]">
                    MATERIALS
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {materials.map((m) => {
                      const active = selectedMaterials.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setSelectedMaterials((prev) =>
                              active ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                            )
                          }
                          className={`border px-3 py-1.5 text-xs ${
                            active
                              ? "border-[#17120e] bg-[#17120e] text-[#e7d1a9]"
                              : "border-[#e4dbce] bg-white text-[#514638]"
                          }`}
                        >
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <JewelleryProductFields onChange={handleCatalogueChange} disabled={saving} />

        <div className="flex justify-end gap-3">
          <Link
            href="/store-admin/products"
            className="border border-[#d8cfc1] bg-white px-5 py-3 text-xs font-medium text-[#514638]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="bg-[#17120e] px-7 py-3 text-xs font-semibold tracking-[0.18em] text-[#e7d1a9] hover:bg-[#2a2018] disabled:opacity-50"
          >
            {saving ? "SAVING..." : "CREATE PRODUCT"}
          </button>
        </div>
      </form>
    </div>
  );
}

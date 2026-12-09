"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import JewelleryProductFields, {
  type JewelleryCataloguePayload,
  type JewellerySpecifications,
  type JewelleryVariant,
} from "@/components/admin/products/JewelleryProductFields";
import { STORE_ADMIN_API_BASE, storeAdminFetch } from "@/lib/store-admin/api";

type ProductImage = {
  id: number;
  image_path: string;
  alt_text?: string | null;
  is_primary: number | boolean;
};

type ProductResponse = {
  data: {
    id: number;
    name: string;
    slug: string;
    sku: string;
    description?: string | null;
    category?: string | null;
    material?: string | null;
    gender?: string | null;
    price: string | number;
    compare_at_price?: string | number | null;
    stock: number;
    status: "active" | "draft" | "inactive";
    is_featured: number | boolean;
    featured_image?: string | null;
    material_ids?: number[];
    collection_ids?: number[];
    variants?: Partial<JewelleryVariant>[];
    specifications?: Partial<JewellerySpecifications> | null;
    images?: ProductImage[];
  };
};

export default function StoreAdminEditProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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
  const [status, setStatus] = useState<"active" | "draft" | "inactive">("active");
  const [isFeatured, setIsFeatured] = useState(false);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [featuredFile, setFeaturedFile] = useState<File | null>(null);

  const [initialVariants, setInitialVariants] = useState<Partial<JewelleryVariant>[]>();
  const [initialSpecs, setInitialSpecs] =
    useState<Partial<JewellerySpecifications> | null>();
  const [catalogue, setCatalogue] = useState<JewelleryCataloguePayload | null>(null);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await storeAdminFetch<ProductResponse>(
        `/api/store-admin/products/${id}`
      );
      const p = res.data;
      setName(p.name || "");
      setSlug(p.slug || "");
      setSku(p.sku || "");
      setDescription(p.description || "");
      setCategory(p.category || "");
      setMaterial(p.material || "");
      setGender(p.gender || "unisex");
      setPrice(String(p.price ?? ""));
      setCompareAtPrice(p.compare_at_price ? String(p.compare_at_price) : "");
      setStock(String(p.stock ?? 0));
      setStatus(p.status || "active");
      setIsFeatured(Boolean(Number(p.is_featured)));
      setImages(p.images || []);
      setInitialVariants(p.variants || []);
      setInitialSpecs(p.specifications || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Product unavailable.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleCatalogueChange = useCallback((val: JewelleryCataloguePayload) => {
    setCatalogue(val);
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", name.trim());
      fd.append("slug", slug.trim());
      fd.append("sku", sku.trim());
      fd.append("description", description.trim());
      fd.append("category", category.trim());
      fd.append("material", material.trim());
      fd.append("gender", gender);
      fd.append("price", price);
      if (compareAtPrice) fd.append("compare_at_price", compareAtPrice);
      fd.append("stock", stock || "0");
      fd.append("status", status);
      fd.append("is_featured", isFeatured ? "1" : "0");
      if (catalogue) {
        fd.append("specifications", JSON.stringify(catalogue.specifications));
        fd.append(
          "variants",
          JSON.stringify(catalogue.variants.filter((v) => v.sku.trim() !== ""))
        );
      }
      if (featuredFile) {
        fd.append("featured_image", featuredFile);
      }

      await storeAdminFetch(`/api/store-admin/products/${id}`, {
        method: "POST",
        requireCsrf: true,
        body: fd,
      });

      if (catalogue && catalogue.media.images.length > 0) {
        const mediaFd = new FormData();
        catalogue.media.images.forEach((img) => mediaFd.append("images[]", img));
        await storeAdminFetch(`/api/store-admin/products/${id}/media/images`, {
          method: "POST",
          requireCsrf: true,
          body: mediaFd,
        });
      }

      setNotice("Product updated successfully.");
      await loadProduct();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSetPrimary(imageId: number) {
    try {
      await storeAdminFetch(
        `/api/store-admin/products/${id}/media/images/${imageId}/primary`,
        { method: "PUT", requireCsrf: true, body: JSON.stringify({}) }
      );
      await loadProduct();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update primary image.");
    }
  }

  async function handleDeleteImage(imageId: number) {
    try {
      await storeAdminFetch(`/api/store-admin/products/${id}/media/images/${imageId}`, {
        method: "DELETE",
        requireCsrf: true,
      });
      await loadProduct();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete image.");
    }
  }

  if (loading) {
    return (
      <div className="p-10 text-center text-xs tracking-widest text-[#8a7c6b]">
        LOADING PRODUCT DETAILS...
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
            CATALOGUE / EDIT PIECE
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">{name}</h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/store-admin/products"
            className="border border-[#d8cfc1] bg-white px-4 py-2 text-xs text-[#514638]"
          >
            ← Back to Products
          </Link>
        </div>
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

      <form onSubmit={handleSave} className="space-y-6">
        <section className="border border-[#e4dbce] bg-white p-6">
          <h2 className="font-serif text-xl text-[#241b14]">Core Information</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Product Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Slug *</label>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">SKU *</label>
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Category</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Material</label>
              <input
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full border border-[#e4dbce] bg-white px-3 py-2.5 text-sm"
              >
                <option value="unisex">Unisex</option>
                <option value="for_her">For Her</option>
                <option value="for_him">For Him</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Price (INR) *</label>
              <input
                required
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">
                Compare-at Price (INR)
              </label>
              <input
                type="number"
                step="0.01"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Stock</label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
                className="w-full border border-[#e4dbce] bg-white px-3 py-2.5 text-sm"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-[#6e6255]">Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">
                Replace Featured Image
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFeaturedFile(e.target.files?.[0] || null)}
                className="w-full border border-[#e4dbce] px-3 py-2 text-xs"
              />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <input
                id="edit-prod-featured"
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <label htmlFor="edit-prod-featured" className="text-sm">
                Featured Product
              </label>
            </div>
          </div>
        </section>

        {images.length > 0 && (
          <section className="border border-[#e4dbce] bg-white p-6">
            <h2 className="font-serif text-xl text-[#241b14]">Existing Gallery Images</h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {images.map((img) => (
                <div key={img.id} className="border border-[#e4dbce] p-2">
                  <img
                    src={`${STORE_ADMIN_API_BASE}/${img.image_path.replace(/^\/+/, "")}`}
                    alt={img.alt_text || name}
                    className="h-32 w-full object-cover"
                  />
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    {img.is_primary ? (
                      <span className="font-semibold text-[#8e6d3d]">Primary</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(img.id)}
                        className="text-[#514638] underline"
                      >
                        Set Primary
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteImage(img.id)}
                      className="text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <JewelleryProductFields
          initialVariants={initialVariants}
          initialSpecifications={initialSpecs}
          onChange={handleCatalogueChange}
          disabled={saving}
        />

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => router.push("/store-admin/products")}
            className="border border-[#d8cfc1] bg-white px-5 py-3 text-xs text-[#514638]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="bg-[#17120e] px-7 py-3 text-xs font-semibold tracking-[0.18em] text-[#e7d1a9] hover:bg-[#2a2018] disabled:opacity-50"
          >
            {saving ? "SAVING..." : "SAVE PRODUCT"}
          </button>
        </div>
      </form>
    </div>
  );
}

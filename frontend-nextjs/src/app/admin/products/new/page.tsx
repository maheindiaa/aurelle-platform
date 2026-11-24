"use client";



import { useCallback, useEffect, useState } from "react";
import JewelleryProductFields, {
  type JewelleryCataloguePayload,
} from "@/components/admin/products/JewelleryProductFields";

import Link from "next/link";

import { useRouter } from "next/navigation";



const API = (

  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

).replace(/\/$/, "");



type CsrfData = {

  name: string;

  hash: string;

};



export default function NewProductPage() {

  const router = useRouter();



  const [form, setForm] = useState({

    name: "",

    slug: "",

    sku: "",

    description: "",

    category: "",

    material: "",

    gender: "unisex",

    price: "",

    compare_at_price: "",

    stock: "0",

    status: "draft",

    is_featured: false,

  });



  const [categories, setCategories] = useState<any[]>([]);

  const [materials, setMaterials] = useState<any[]>([]);

  const [materialIds, setMaterialIds] = useState<string[]>([]);

  const [loadingOptions, setLoadingOptions] = useState(true);









  const [pricingMode, setPricingMode] = useState<

    "direct" | "percentage" | "fixed"

  >("direct");



  const [discountValue, setDiscountValue] = useState("");



  const [manualPriceOverride, setManualPriceOverride] = useState(false);





  const [image, setImage] = useState<File | null>(null);

  const [preview, setPreview] = useState("");

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  const [catalogue, setCatalogue] = useState<JewelleryCataloguePayload>({
    variants: [],
    specifications: {
      metal_type: "", gross_weight: "", net_weight: "", stone_type: "",
      stone_weight_carat: "", diamond_cut: "", diamond_clarity: "",
      diamond_color: "", dimensions: "", certification: "",
      care_instructions: "", additional_specs: "",
    },
    media: { images: [], videoFile: null, videoUrl: "" },
  });

  const handleCatalogueChange = useCallback(
    (value: JewelleryCataloguePayload) => setCatalogue(value),
    []
  );



  useEffect(() => {

    async function loadOptions() {

      try {

        const [categoryResponse, materialResponse] = await Promise.all([

          fetch(`${API}/api/admin/categories`, {

            credentials: "include",

            cache: "no-store",

          }),

          fetch(`${API}/api/admin/materials`, {

            credentials: "include",

            cache: "no-store",

          }),

        ]);



        const categoryResult = await categoryResponse.json();

        const materialResult = await materialResponse.json();



        if (!categoryResponse.ok || !materialResponse.ok) {

          throw new Error("Unable to load categories and materials.");

        }



        setCategories(

          (categoryResult.data || []).filter(

            (item: any) => item.status === "active"

          )

        );



        setMaterials(

          (materialResult.data || []).filter(

            (item: any) => item.status === "active"

          )

        );

      } catch (error) {

        setError(

          error instanceof Error ? error.message : "Unable to load options."

        );

      } finally {

        setLoadingOptions(false);

      }

    }



    loadOptions();

  }, []);



  function updateField(name: string, value: string | boolean) {

    setForm((previous) => {

      const updated = { ...previous, [name]: value };



      if (name === "name" && typeof value === "string") {

        updated.slug = value

          .toLowerCase()

          .trim()

          .replace(/[^a-z0-9]+/g, "-")

          .replace(/^-|-$/g, "");

      }



      return updated;

    });

  }



  function calculateSellingPrice(

    mrp: string,  

    discount: string,

    mode: "percentage" | "fixed"

  ) {

    const originalPrice = Number(mrp);

    const discountAmount = Number(discount);



    if (

      !originalPrice ||

      originalPrice <= 0 ||

      !discount ||

      discountAmount < 0

    ) {

      return "";

    }



    let finalPrice = originalPrice;



    if (mode === "percentage") {

      if (discountAmount > 100) return "";

      finalPrice = originalPrice - (originalPrice * discountAmount) / 100;

    } else {

      if (discountAmount > originalPrice) return "";

      finalPrice = originalPrice - discountAmount;

    }



    return String(Math.round(finalPrice));

  }



  function updateDiscount(value: string) {

    setDiscountValue(value);



    if (pricingMode === "direct" || manualPriceOverride) return;



    setForm((previous) => ({

      ...previous,

      price: calculateSellingPrice(

        previous.compare_at_price,

        value,

        pricingMode

      ),

    }));

  }



  function handleImage(file?: File) {

    if (!file) return;



    const allowed = ["image/jpeg", "image/png", "image/webp"];



    if (!allowed.includes(file.type)) {

      setError("Only JPG, PNG and WEBP images are allowed.");

      return;

    }



    if (file.size > 5 * 1024 * 1024) {

      setError("Image size must not exceed 5 MB.");

      return;

    }



    setError("");

    setImage(file);

    setPreview(URL.createObjectURL(file));

  }



  async function getCsrf(): Promise<CsrfData> {

    const response = await fetch(`${API}/api/admin/csrf`, {

      credentials: "include",

      cache: "no-store",

    });



    const result = await response.json();



    if (!response.ok || !result.csrf?.hash) {

      throw new Error("Unable to get security token. Please login again.");

    }



    return result.csrf;

  }



  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {

    e.preventDefault();

    setError("");

    setSuccess("");



    if (!form.name.trim() || !form.sku.trim() || !form.price) {

      setError("Please fill in product name, SKU and price.");

      return;

    }



    setSaving(true);



    try {

      const token = await getCsrf();

      const body = new FormData();



      Object.entries(form).forEach(([key, value]) => {

        body.append(key, String(value));

      });



      materialIds.forEach((id) => {

        body.append("material_ids[]", id);

      });

      body.append("variants", JSON.stringify(catalogue.variants));
      body.append("specifications", JSON.stringify(catalogue.specifications));



      if (image) {

        body.append("featured_image", image);

      }



      const response = await fetch(`${API}/api/admin/products`, {

        method: "POST",

        credentials: "include",

        headers: {

          "X-CSRF-TOKEN": token.hash,

        },

        body,

      });



      const result = await response.json();



      if (!response.ok || result.status !== "success") {

        const validationErrors = result.errors

          ? Object.values(result.errors).join(" ")

          : "";



        throw new Error(

          validationErrors || result.message || "Unable to save product."

        );

      }



      const productId = Number(result.id);

      if (!productId) {
        throw new Error("Product was created, but the API did not return its ID.");
      }

      if (catalogue.media.images.length > 0) {
        const mediaToken = await getCsrf();
        const imageBody = new FormData();
        catalogue.media.images.forEach((file) => imageBody.append("images[]", file));

        const imageResponse = await fetch(
          `${API}/api/admin/products/${productId}/media/images`,
          {
            method: "POST",
            credentials: "include",
            headers: { "X-CSRF-TOKEN": mediaToken.hash },
            body: imageBody,
          }
        );
        const imageResult = await imageResponse.json();

        if (!imageResponse.ok || imageResult.status !== "success") {
          throw new Error(imageResult.message || "Product created, but gallery image upload failed.");
        }
      }

      if (catalogue.media.videoFile || catalogue.media.videoUrl.trim()) {
        const videoToken = await getCsrf();
        const videoBody = new FormData();

        if (catalogue.media.videoFile) {
          videoBody.append("video", catalogue.media.videoFile);
        } else {
          videoBody.append("video_url", catalogue.media.videoUrl.trim());
        }
        videoBody.append("title", `${form.name} product video`);

        const videoResponse = await fetch(
          `${API}/api/admin/products/${productId}/media/videos`,
          {
            method: "POST",
            credentials: "include",
            headers: { "X-CSRF-TOKEN": videoToken.hash },
            body: videoBody,
          }
        );
        const videoResult = await videoResponse.json();

        if (!videoResponse.ok || videoResult.status !== "success") {
          throw new Error(videoResult.message || "Product and gallery saved, but video upload failed.");
        }
      }

      setSuccess("Product and jewellery catalogue saved successfully.");
      router.push("/admin/products");
      router.refresh();

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Something went wrong."

      );

    } finally {

      setSaving(false);

    }

  }



  const inputClass =

    "mt-2 w-full border border-[#e6e0d5] bg-white px-4 py-3 text-sm text-[#29251f] outline-none transition focus:border-[#a17d43]";



  const labelClass =

    "text-[10px] font-semibold uppercase tracking-[0.16em] text-[#81796d]";



  return (

    <div className="min-h-screen bg-[#f7f5f0] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">

      <div className="mx-auto max-w-[1100px]">



        <div className="mb-7">

          <Link

            href="/admin/products"

            className="text-xs font-medium text-[#a17d43] hover:text-[#29251f]"

          >

            ← Back to Products

          </Link>



          <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a17d43]">

            ELARVYN · CATALOGUE

          </p>



          <h1 className="mt-2 font-serif text-3xl text-[#29251f] sm:text-4xl">

            Add New Product

          </h1>



          <p className="mt-2 text-sm text-[#89847b]">

            Add a new piece to your jewellery collection.

          </p>

        </div>



        {error && (

          <div className="mb-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">

            {error}

          </div>

        )}



        {success && (

          <div className="mb-5 border border-green-200 bg-green-50 p-4 text-sm text-green-700">

            {success}

          </div>

        )}



        <form onSubmit={handleSubmit}>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">



            {/* Main form */}

            <div className="space-y-6 lg:col-span-2">



              <section className="border border-[#e9e4da] bg-white p-5 sm:p-7">

                <h2 className="font-serif text-xl text-[#29251f]">

                  General Information

                </h2>



                <div className="mt-6">

                  <label className={labelClass}>Product Name *</label>

                  <input

                    required

                    maxLength={200}

                    value={form.name}

                    onChange={(e) => updateField("name", e.target.value)}

                    placeholder="e.g. Classic Diamond Necklace"

                    className={inputClass}

                  />

                </div>



                <div className="mt-5">

                  <label className={labelClass}>Description</label>

                  <textarea

                    rows={5}

                    value={form.description}

                    onChange={(e) =>

                      updateField("description", e.target.value)

                    }

                    placeholder="Describe the jewellery, craftsmanship and details..."

                    className={inputClass}

                  />

                </div>



                <div className="mt-5">

                  <label className={labelClass}>Product Slug *</label>

                  <input

                    required

                    maxLength={220}

                    value={form.slug}

                    onChange={(e) => updateField("slug", e.target.value)}

                    className={inputClass}

                  />

                  <p className="mt-2 text-[11px] text-[#a39b8e]">

                    Automatically generated from product name. You can edit it.

                  </p>

                </div>

              </section>





              <section className="border border-[#e9e4da] bg-white p-5 sm:p-7">

                <h2 className="font-serif text-xl text-[#29251f]">

                  Pricing & Inventory

                </h2>



                <div className="mt-6 space-y-5">



                  <div>

                    <label className={labelClass}>Pricing Method</label>



                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">

                      {[

                        { value: "direct", label: "Direct Price" },

                        { value: "percentage", label: "Percentage OFF" },

                        { value: "fixed", label: "Fixed ₹ OFF" },

                      ].map((item) => (

                        <button

                          key={item.value}

                          type="button"

                          onClick={() => {

                            const mode = item.value as

                              | "direct"

                              | "percentage"

                              | "fixed";



                            setPricingMode(mode);

                            setManualPriceOverride(false);



                            if (mode !== "direct") {

                              setForm((previous) => ({

                                ...previous,

                                price: calculateSellingPrice(

                                  previous.compare_at_price,

                                  discountValue,

                                  mode

                                ),

                              }));

                            }

                          }}

                          className={`border px-3 py-3 text-xs font-semibold transition ${

                            pricingMode === item.value

                              ? "border-[#C6A15B] bg-[#f6f0e5] text-[#8b682e]"

                              : "border-[#e6e0d5] bg-white text-[#81796d]"

                          }`}

                        >

                          {item.label}

                        </button>

                      ))}

                    </div>

                  </div>



                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">



                    <div>

                      <label className={labelClass}>MRP / Original Price (₹)</label>

                      <input

                        type="number"

                        min="0"

                        step="0.01"

                        value={form.compare_at_price}

                        onChange={(e) => {

                          const mrp = e.target.value;



                          if (pricingMode !== "direct" && !manualPriceOverride) {

                            setForm((previous) => ({

                              ...previous,

                              compare_at_price: mrp,

                              price: calculateSellingPrice(

                                mrp,

                                discountValue,

                                pricingMode

                              ),

                            }));

                          } else {

                            updateField("compare_at_price", mrp);

                          }

                        }}

                        placeholder="50000"

                        className={inputClass}

                      />

                    </div>



                    {pricingMode !== "direct" && (

                      <div>

                        <label className={labelClass}>

                          {pricingMode === "percentage"

                            ? "Discount Percentage (%)"

                            : "Discount Amount (₹)"}

                        </label>



                        <input

                          type="number"

                          min="0"

                          max={pricingMode === "percentage" ? "100" : undefined}

                          step="0.01"

                          value={discountValue}

                          onChange={(e) => updateDiscount(e.target.value)}

                          placeholder={pricingMode === "percentage" ? "20" : "5000"}

                          className={inputClass}

                        />

                      </div>

                    )}



                    <div>

                      <label className={labelClass}>

                        Final Selling Price (₹) *

                      </label>



                      <input

                        required

                        type="number"

                        min="0.01"

                        step="0.01"

                        value={form.price}

                        disabled={pricingMode !== "direct" && !manualPriceOverride}

                        onChange={(e) => updateField("price", e.target.value)}

                        placeholder="40000"

                        className={`${inputClass} ${

                          pricingMode !== "direct" && !manualPriceOverride

                            ? "bg-[#f7f5f0]"

                            : ""

                        }`}

                      />



                      {pricingMode !== "direct" && (

                        <label className="mt-3 flex items-center gap-2 text-xs text-[#81796d]">

                          <input

                            type="checkbox"

                            checked={manualPriceOverride}

                            onChange={(e) => {

                              const enabled = e.target.checked;

                              setManualPriceOverride(enabled);



                              if (!enabled) {

                                setForm((previous) => ({

                                  ...previous,

                                  price: calculateSellingPrice(

                                    previous.compare_at_price,

                                    discountValue,

                                    pricingMode

                                  ),

                                }));

                              }

                            }}

                            className="accent-[#a17d43]"

                          />

                          Manually override selling price

                        </label>

                      )}

                    </div>

                  </div>



                  {Number(form.compare_at_price) > Number(form.price) &&

                    Number(form.price) > 0 && (

                      <div className="border border-[#e9e0ce] bg-[#faf7f0] p-4">

                        <p className="text-xs font-semibold uppercase tracking-wider text-[#92713a]">

                          Pricing Summary

                        </p>



                        <div className="mt-3 flex justify-between text-sm">

                          <span className="text-[#81796d]">Original MRP</span>

                          <span>

                            ₹{Number(form.compare_at_price).toLocaleString("en-IN")}

                          </span>

                        </div>



                        <div className="mt-2 flex justify-between text-sm">

                          <span className="text-[#81796d]">You Save</span>

                          <span className="font-semibold text-green-700">

                            ₹{(

                              Number(form.compare_at_price) - Number(form.price)

                            ).toLocaleString("en-IN")}

                          </span>

                        </div>



                        <div className="mt-3 flex items-center justify-between border-t border-[#e9e0ce] pt-3">

                          <span className="font-semibold text-[#29251f]">

                            Final Selling Price

                          </span>

                          <span className="font-serif text-xl text-[#8b682e]">

                            ₹{Number(form.price).toLocaleString("en-IN")}

                          </span>

                        </div>



                        <span className="mt-2 inline-block bg-[#eaf2e8] px-2 py-1 text-xs font-bold text-green-700">

                          {Math.round(

                            ((Number(form.compare_at_price) - Number(form.price)) /

                              Number(form.compare_at_price)) * 100

                          )}% OFF

                        </span>

                      </div>

                    )}

                </div>



                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">

                  <div>

                    <label className={labelClass}>SKU *</label>

                    <input

                      required

                      maxLength={100}

                      value={form.sku}

                      onChange={(e) => updateField("sku", e.target.value.toUpperCase())}

                      placeholder="ELA-RING-001"

                      className={inputClass}

                    />

                  </div>



                  <div>

                    <label className={labelClass}>Stock Quantity</label>

                    <input

                      type="number"

                      min="0"

                      value={form.stock}

                      onChange={(e) => updateField("stock", e.target.value)}

                      className={inputClass}

                    />

                  </div>

                </div>

              </section>





              <section className="border border-[#e9e4da] bg-white p-5 sm:p-7">

                <h2 className="font-serif text-xl text-[#29251f]">

                  Product Classification

                </h2>



                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">



                  {/* CATEGORY */}

                  <div>

                    <label className={labelClass}>Category</label>



                    <select

                      value={form.category}

                      onChange={(e) => updateField("category", e.target.value)}

                      className={inputClass}

                      disabled={loadingOptions}

                    >

                      <option value="">

                        {loadingOptions ? "Loading categories..." : "Select Category"}

                      </option>



                      {categories.map((category) => (

                        <option key={category.id} value={category.name}>

                          {category.name}

                        </option>

                      ))}

                    </select>

                  </div>



                  {/* GENDER */}

                  <div>

                    <label className={labelClass}>Gender</label>



                    <select

                      value={form.gender}

                      onChange={(e) => updateField("gender", e.target.value)}

                      className={inputClass}

                    >

                      <option value="unisex">Unisex</option>

                      <option value="for_her">For Her</option>

                      <option value="for_him">For Him</option>

                    </select>

                  </div>



                  {/* MATERIALS */}

                  <div className="sm:col-span-2">

                    <label className={labelClass}>Materials</label>



                    <select

                      multiple

                      value={materialIds}

                      onChange={(e) => {

                        const selectedIds = Array.from(

                          e.target.selectedOptions,

                          (option) => option.value

                        );



                        setMaterialIds(selectedIds);



                        const firstMaterial = materials.find(

                          (item) => String(item.id) === selectedIds[0]

                        );



                        updateField("material", firstMaterial?.name || "");

                      }}

                      className={`${inputClass} min-h-[120px]`}

                      disabled={loadingOptions}

                    >

                      {materials.map((material) => (

                        <option key={material.id} value={String(material.id)}>

                          {material.name}

                        </option>

                      ))}

                    </select>



                    <p className="mt-2 text-xs text-[#928b7f]">

                      Hold Ctrl to select multiple materials.

                    </p>

                  </div>



                </div>

              </section>

              <JewelleryProductFields
                onChange={handleCatalogueChange}
                disabled={saving}
              />
            </div>



            {/* Right column */}

            <div className="space-y-6">



              <section className="border border-[#e9e4da] bg-white p-5">

                <h2 className="font-serif text-xl text-[#29251f]">

                  Product Image

                </h2>



                <label className="mt-5 flex min-h-[220px] cursor-pointer flex-col items-center justify-center border border-dashed border-[#cfc5b4] bg-[#faf9f6] p-4 text-center transition hover:border-[#a17d43]">

                  {preview ? (

                    // eslint-disable-next-line @next/next/no-img-element

                    <img

                      src={preview}

                      alt="Product preview"

                      className="max-h-[220px] w-full object-contain"

                    />

                  ) : (

                    <>

                      <span className="text-4xl text-[#b49a6b]">◇</span>

                      <span className="mt-4 text-sm text-[#29251f]">

                        Upload product image

                      </span>

                      <span className="mt-2 text-[10px] text-[#928b7f]">

                        JPG, PNG or WEBP · Maximum 5 MB

                      </span>

                    </>

                  )}



                  <input

                    type="file"

                    accept="image/jpeg,image/png,image/webp"

                    className="hidden"

                    onChange={(e) => handleImage(e.target.files?.[0])}

                  />

                </label>



                {image && (

                  <button

                    type="button"

                    onClick={() => {

                      setImage(null);

                      setPreview("");

                    }}

                    className="mt-3 text-xs text-red-600 underline"

                  >

                    Remove selected image

                  </button>

                )}

              </section>



              <section className="border border-[#e9e4da] bg-white p-5">

                <h2 className="font-serif text-xl text-[#29251f]">

                  Product Status

                </h2>



                <label className={`${labelClass} mt-5 block`}>

                  Visibility

                </label>



                <select

                  value={form.status}

                  onChange={(e) => updateField("status", e.target.value)}

                  className={inputClass}

                >

                  <option value="draft">Draft</option>

                  <option value="active">Active</option>

                  <option value="inactive">Inactive</option>

                </select>



                <label className="mt-6 flex cursor-pointer items-center gap-3">

                  <input

                    type="checkbox"

                    checked={form.is_featured}

                    onChange={(e) =>

                      updateField("is_featured", e.target.checked)

                    }

                    className="h-4 w-4 accent-[#a17d43]"

                  />

                  <span className="text-sm text-[#514b42]">

                    Mark as featured product

                  </span>

                </label>

              </section>



              <section className="border border-[#e9e4da] bg-white p-5">

                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">

                  ELARVYN

                </p>

                <p className="mt-3 font-serif text-lg text-[#29251f]">

                  Fine Jewellery House

                </p>

                <p className="mt-2 text-xs leading-6 text-[#928b7f]">

                  Timeless by Design. Eternal by Nature.

                </p>

              </section>

            </div>

          </div>



          <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-[#e5dfd3] pt-6 sm:flex-row">

            <Link

              href="/admin/products"

              className="border border-[#dcd5c9] px-7 py-3 text-center text-xs font-semibold uppercase tracking-wider text-[#625d54] hover:bg-white"

            >

              Cancel

            </Link>



            <button

              type="submit"

              disabled={saving}

              className="bg-[#29251f] px-8 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#a17d43] disabled:cursor-not-allowed disabled:opacity-50"

            >

              {saving ? "Saving Product..." : "Save Product"}

            </button>

          </div>

        </form>

      </div>

    </div>

  );

}

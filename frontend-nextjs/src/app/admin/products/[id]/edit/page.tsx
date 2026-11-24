"use client";



import { useCallback, useEffect, useState, type FormEvent } from "react";
import JewelleryProductFields, { type JewelleryCataloguePayload } from "@/components/admin/products/JewelleryProductFields";

import Link from "next/link";

import { useParams, useRouter } from "next/navigation";



const API = (

  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

).replace(/\/$/, "");



type Product = {

  id: number;

  name: string;

  slug: string;

  sku: string;

  description: string | null;

  category: string | null;

  material: string | null;

  gender: "for_her" | "for_him" | "unisex";

  material_ids?: number[];

  // Extended catalogue data returned by ProductController::show()
  variants?: Array<Record<string, any>>;
  specifications?: Record<string, any> | null;
  images?: Array<Record<string, any>>;
  videos?: Array<Record<string, any>>;

  price: string | number;

  compare_at_price: string | number | null;

  stock: number;

  featured_image: string | null;

  status: "draft" | "active" | "inactive";

  is_featured: number | boolean;

};



type ProductForm = {

  name: string;

  slug: string;

  sku: string;

  description: string;

  category: string;

  material: string;

  gender: "for_her" | "for_him" | "unisex";

  price: string;

  compare_at_price: string;

  stock: string;

  status: "draft" | "active" | "inactive";

  is_featured: boolean;

};



type CsrfData = {

  name: string;

  hash: string;

};



const emptyForm: ProductForm = {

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

};



function imageUrl(path?: string | null) {

  if (!path) return "";



  if (path.startsWith("http://") || path.startsWith("https://")) {

    return path;

  }



  return `${API}/${path.replace(/^\/+/, "")}`;

}



export default function EditProductPage() {

  const router = useRouter();

  const params = useParams<{ id: string }>();

  const productId = params.id;



  const [form, setForm] = useState<ProductForm>(emptyForm);



  const [pricingMode, setPricingMode] = useState<

    "direct" | "percentage" | "fixed"

  >("direct");



  const [discountValue, setDiscountValue] = useState("");



  const [manualPriceOverride, setManualPriceOverride] = useState(false);  

  const [currentImage, setCurrentImage] = useState("");

  const [newImage, setNewImage] = useState<File | null>(null);

  const [preview, setPreview] = useState("");



  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");



  const [categories, setCategories] = useState<any[]>([]);

  const [materials, setMaterials] = useState<any[]>([]);

  const [materialIds, setMaterialIds] = useState<string[]>([]);

  const [loadingOptions, setLoadingOptions] = useState(true);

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
  const [initialVariants, setInitialVariants] = useState<any[]>([]);
  const [initialSpecifications, setInitialSpecifications] = useState<Record<string, any> | null>(null);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [existingVideos, setExistingVideos] = useState<any[]>([]);
  const [mediaBusy, setMediaBusy] = useState(false);

  const handleCatalogueChange = useCallback((value: JewelleryCataloguePayload) => {
    setCatalogue(value);
  }, []);



  const inputClass =

    "mt-2 w-full border border-[#e6e0d5] bg-white px-4 py-3 text-sm text-[#29251f] outline-none transition focus:border-[#a17d43]";



  const labelClass =

    "text-[10px] font-semibold uppercase tracking-[0.16em] text-[#81796d]";



  const updateField = (

    name: keyof ProductForm,

    value: string | boolean

  ) => {

    setForm((previous) => ({

      ...previous,

      [name]: value,

    }));

  };







  function calculateSellingPrice(

    mrp: string,

    discount: string,

    mode: "percentage" | "fixed"

  ): string {

    const originalPrice = Number(mrp);

    const discountAmount = Number(discount);



    if (

      !mrp ||

      originalPrice <= 0 ||

      discount === "" ||

      !Number.isFinite(discountAmount) ||

      discountAmount < 0

    ) {

      return "";

    }



    let finalPrice = originalPrice;



    if (mode === "percentage") {

      if (discountAmount > 100) return "";



      finalPrice =

        originalPrice - (originalPrice * discountAmount) / 100;

    } else {

      if (discountAmount > originalPrice) return "";



      finalPrice = originalPrice - discountAmount;

    }



    return String(Math.round(finalPrice));

  }



  function updateDiscount(value: string) {

    setDiscountValue(value);



    if (pricingMode === "direct" || manualPriceOverride) {

      return;

    }



    setForm((previous) => ({

      ...previous,

      price: calculateSellingPrice(

        previous.compare_at_price,

        value,

        pricingMode

      ),

    }));

  }





  const loadProduct = useCallback(async () => {

    setLoading(true);

    setError("");



    try {

      const response = await fetch(

        `${API}/api/admin/products/${productId}`,

        {

          credentials: "include",

          cache: "no-store",

        }

      );



      if (response.status === 401) {

        router.replace("/admin/login");

        return;

      }



      const result = await response.json();



      if (!response.ok || result.status !== "success" || !result.data) {

        throw new Error(result.message || "Unable to load product.");

      }



      const product: Product = result.data;



      setForm({

        name: product.name || "",

        slug: product.slug || "",

        sku: product.sku || "",

        description: product.description || "",

        category: product.category || "",

        material: product.material || "",

        gender: product.gender || "unisex",

        price: String(product.price ?? ""),

        compare_at_price: String(product.compare_at_price ?? ""),

        stock: String(product.stock ?? 0),

        status: product.status || "draft",

        is_featured:

          product.is_featured === true ||

          Number(product.is_featured) === 1,

      });



      setMaterialIds(

        (product.material_ids || []).map((id) => String(id))

      );











      const mrp = Number(product.compare_at_price || 0);

      const sellingPrice = Number(product.price || 0);



      if (mrp > sellingPrice && sellingPrice > 0) {

        const percentage = ((mrp - sellingPrice) / mrp) * 100;



        setPricingMode("percentage");

        setDiscountValue(String(Number(percentage.toFixed(2))));

        setManualPriceOverride(false);

      } else {

        setPricingMode("direct");

        setDiscountValue("");

        setManualPriceOverride(false);

      }





      setCurrentImage(product.featured_image || "");
      setInitialVariants(Array.isArray(product.variants) ? product.variants : []);
      setInitialSpecifications(product.specifications || null);
      setExistingImages(Array.isArray(product.images) ? product.images : []);
      setExistingVideos(Array.isArray(product.videos) ? product.videos : []);

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Unable to load product."

      );

    } finally {

      setLoading(false);

    }

  }, [productId, router]);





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

      } catch (err) {

        setError(

          err instanceof Error ? err.message : "Unable to load options."

        );

      } finally {

        setLoadingOptions(false);

      }

    }



    loadOptions();

  }, []);



  useEffect(() => {

    if (productId) {

      loadProduct();

    }

  }, [productId, loadProduct]);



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

    setNewImage(file);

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



  async function handleSubmit(e: FormEvent<HTMLFormElement>) {

    e.preventDefault();



    setError("");

    setSuccess("");





    if (

      !form.name.trim() ||

      !form.slug.trim() ||

      !form.sku.trim() ||

      !form.price

    ) {

      setError(

        "Please fill in product name, slug, SKU and selling price."

      );

      return;

    }



    if (Number(form.price) <= 0 || !Number.isFinite(Number(form.price))) {

      setError("Selling price must be greater than zero.");

      return;

    }



    if (pricingMode !== "direct") {

      if (!form.compare_at_price || Number(form.compare_at_price) <= 0) {

        setError("Please enter a valid MRP before applying a discount.");

        return;

      }



      if (discountValue === "" || Number(discountValue) < 0) {

        setError("Please enter a valid discount amount.");

        return;

      }



      if (

        pricingMode === "percentage" &&

        Number(discountValue) > 100

      ) {

        setError("Discount percentage cannot exceed 100%.");

        return;

      }



      if (

        pricingMode === "fixed" &&

        Number(discountValue) >= Number(form.compare_at_price)

      ) {

        setError("Fixed discount must be less than the MRP.");

        return;

      }



      if (!manualPriceOverride) {

        const calculatedPrice = calculateSellingPrice(

          form.compare_at_price,

          discountValue,

          pricingMode

        );



        if (!calculatedPrice || Number(calculatedPrice) <= 0) {

          setError("Please check your discount and selling price.");

          return;

        }

      }

    }



    if (

      form.compare_at_price &&

      Number(form.compare_at_price) < Number(form.price)

    ) {

      setError("MRP cannot be lower than the selling price.");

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



      if (newImage) {

        body.append("featured_image", newImage);

      }



      // POST + _method lets PHP receive multipart fields and image.

      // CodeIgniter routes this as PUT /api/admin/products/{id}.

      body.append("_method", "PUT");



      const response = await fetch(

        `${API}/api/admin/products/${productId}`,

        {

          method: "POST",

          credentials: "include",

          headers: {

            "X-CSRF-TOKEN": token.hash,

          },

          body,

        }

      );



      const result = await response.json();



      if (!response.ok || result.status !== "success") {

        const validationErrors = result.errors

          ? Object.values(result.errors).join(" ")

          : "";



        throw new Error(

          validationErrors || result.message || "Unable to update product."

        );

      }



      // Upload newly selected gallery images and optional video after product update.
      if (catalogue.media.images.length || catalogue.media.videoFile || catalogue.media.videoUrl.trim()) {
        setMediaBusy(true);
        if (catalogue.media.images.length) {
          const imageToken = await getCsrf();
          const imageBody = new FormData();
          catalogue.media.images.forEach((file) => imageBody.append("images[]", file));
          const imageResponse = await fetch(`${API}/api/admin/products/${productId}/media/images`, {
            method: "POST", credentials: "include",
            headers: { "X-CSRF-TOKEN": imageToken.hash }, body: imageBody,
          });
          const imageResult = await imageResponse.json();
          if (!imageResponse.ok || imageResult.status !== "success") {
            throw new Error(imageResult.message || "Product updated, but gallery image upload failed.");
          }
        }
        if (catalogue.media.videoFile || catalogue.media.videoUrl.trim()) {
          const videoToken = await getCsrf();
          const videoBody = new FormData();
          if (catalogue.media.videoFile) videoBody.append("video", catalogue.media.videoFile);
          if (catalogue.media.videoUrl.trim()) videoBody.append("video_url", catalogue.media.videoUrl.trim());
          videoBody.append("title", `${form.name} product video`);
          const videoResponse = await fetch(`${API}/api/admin/products/${productId}/media/videos`, {
            method: "POST", credentials: "include",
            headers: { "X-CSRF-TOKEN": videoToken.hash }, body: videoBody,
          });
          const videoResult = await videoResponse.json();
          if (!videoResponse.ok || videoResult.status !== "success") {
            throw new Error(videoResult.message || "Product updated, but video upload failed.");
          }
        }
      }
      setMediaBusy(false);
      setSuccess("Product updated successfully.");



      router.push("/admin/products");

      router.refresh();

    } catch (err) {

      setError(

        err instanceof Error ? err.message : "Something went wrong."

      );

    } finally {

      setMediaBusy(false);
      setSaving(false);

    }

  }



  if (loading) {

    return (

      <div className="flex min-h-[60vh] items-center justify-center bg-[#f7f5f0]">

        <p className="font-serif text-lg text-[#8b682e]">

          Loading Product...

        </p>

      </div>

    );

  }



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

            Edit Product

          </h1>



          <p className="mt-2 text-sm text-[#89847b]">

            Update your jewellery collection details.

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



            <div className="space-y-6 lg:col-span-2">



              {/* GENERAL INFORMATION */}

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

                </div>

              </section>





              {/* PRICING AND INVENTORY */}

              <section className="border border-[#e9e4da] bg-white p-5 sm:p-7">

                <h2 className="font-serif text-xl text-[#29251f]">

                  Pricing & Inventory

                </h2>



                {/* PRICING MODE */}

                <div className="mt-6">

                  <label className={labelClass}>

                    Choose Pricing Method

                  </label>



                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">

                    <button

                      type="button"

                      onClick={() => {

                        setPricingMode("direct");

                        setDiscountValue("");

                        setManualPriceOverride(false);

                      }}

                      className={`border px-3 py-4 text-sm transition ${

                        pricingMode === "direct"

                          ? "border-[#a17d43] bg-[#faf7f0] text-[#8b682e]"

                          : "border-[#e6e0d5] text-[#625d54] hover:border-[#a17d43]"

                      }`}

                    >

                      <span className="block font-semibold">

                        Direct Price

                      </span>

                      <span className="mt-1 block text-xs">

                        Set selling price manually

                      </span>

                    </button>



                    <button

                      type="button"

                      onClick={() => {

                        setPricingMode("percentage");

                        setManualPriceOverride(false);

                        setForm((previous) => ({

                          ...previous,

                          price: calculateSellingPrice(

                            previous.compare_at_price,

                            discountValue,

                            "percentage"

                          ),

                        }));

                      }}

                      className={`border px-3 py-4 text-sm transition ${

                        pricingMode === "percentage"

                          ? "border-[#a17d43] bg-[#faf7f0] text-[#8b682e]"

                          : "border-[#e6e0d5] text-[#625d54] hover:border-[#a17d43]"

                      }`}

                    >

                      <span className="block font-semibold">

                        Percentage OFF (%)

                      </span>

                      <span className="mt-1 block text-xs">

                        Discount by percentage

                      </span>

                    </button>



                    <button

                      type="button"

                      onClick={() => {

                        setPricingMode("fixed");

                        setManualPriceOverride(false);

                        setForm((previous) => ({

                          ...previous,

                          price: calculateSellingPrice(

                            previous.compare_at_price,

                            discountValue,

                            "fixed"

                          ),

                        }));

                      }}

                      className={`border px-3 py-4 text-sm transition ${

                        pricingMode === "fixed"

                          ? "border-[#a17d43] bg-[#faf7f0] text-[#8b682e]"

                          : "border-[#e6e0d5] text-[#625d54] hover:border-[#a17d43]"

                      }`}

                    >

                      <span className="block font-semibold">

                        Fixed ₹ OFF

                      </span>

                      <span className="mt-1 block text-xs">

                        Discount by fixed amount

                      </span>

                    </button>

                  </div>

                </div>



                {/* MRP AND DISCOUNT */}

                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">

                  <div>

                    <label className={labelClass}>

                      MRP / Original Price (₹)

                    </label>



                    <input

                      type="number"

                      min="0"

                      step="0.01"

                      value={form.compare_at_price}

                      onChange={(e) => {

                        const value = e.target.value;



                        setForm((previous) => ({

                          ...previous,

                          compare_at_price: value,

                          ...(pricingMode !== "direct" &&

                          !manualPriceOverride

                            ? {

                                price: calculateSellingPrice(

                                  value,

                                  discountValue,

                                  pricingMode

                                ),

                              }

                            : {}),

                        }));

                      }}

                      className={inputClass}

                    />

                  </div>



                  {pricingMode !== "direct" && (

                    <div>

                      <label className={labelClass}>

                        {pricingMode === "percentage"

                          ? "Discount Percentage (%)"

                          : "Fixed Discount Amount (₹)"}

                      </label>



                      <input

                        type="number"

                        min="0"

                        step="0.01"

                        max={

                          pricingMode === "percentage"

                            ? "100"

                            : undefined

                        }

                        value={discountValue}

                        onChange={(e) => updateDiscount(e.target.value)}

                        placeholder={

                          pricingMode === "percentage"

                            ? "Example: 20"

                            : "Example: 500"

                        }

                        className={inputClass}

                      />

                    </div>

                  )}

                </div>



                {/* FINAL SELLING PRICE */}

                <div className="mt-5">

                  <label className={labelClass}>

                    Final Selling Price (₹) *

                  </label>



                  <input

                    required

                    type="number"

                    min="0.01"

                    step="0.01"

                    value={form.price}

                    disabled={

                      pricingMode !== "direct" && !manualPriceOverride

                    }

                    onChange={(e) => {

                      updateField("price", e.target.value);

                      if (pricingMode !== "direct") {

                        setManualPriceOverride(true);

                      }

                    }}

                    className={`${inputClass} ${

                      pricingMode !== "direct" && !manualPriceOverride

                        ? "cursor-not-allowed bg-[#f7f5f0]"

                        : ""

                    }`}

                  />



                  {pricingMode !== "direct" && (

                    <label className="mt-4 flex cursor-pointer items-center gap-3">

                      <input

                        type="checkbox"

                        checked={manualPriceOverride}

                        onChange={(e) => {

                          const checked = e.target.checked;

                          setManualPriceOverride(checked);



                          if (!checked) {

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

                        className="h-4 w-4 accent-[#a17d43]"

                      />



                      <span className="text-sm text-[#514b42]">

                        Manually override calculated selling price

                      </span>

                    </label>

                  )}

                </div>



                {/* SKU AND STOCK */}

                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">

                  <div>

                    <label className={labelClass}>SKU *</label>



                    <input

                      required

                      maxLength={100}

                      value={form.sku}

                      onChange={(e) =>

                        updateField("sku", e.target.value.toUpperCase())

                      }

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



                {/* PRICING SUMMARY */}

                {Number(form.compare_at_price) > 0 &&

                  Number(form.price) > 0 &&

                  Number(form.compare_at_price) >= Number(form.price) && (

                    <div className="mt-6 border border-[#e9e0ce] bg-[#faf7f0] p-4">

                      <p className="text-xs font-semibold uppercase tracking-wider text-[#92713a]">

                        Pricing Summary

                      </p>



                      <div className="mt-3 flex justify-between text-sm">

                        <span className="text-[#81796d]">

                          Original MRP

                        </span>

                        <span>

                          ₹

                          {Number(form.compare_at_price).toLocaleString(

                            "en-IN"

                          )}

                        </span>

                      </div>



                      <div className="mt-2 flex justify-between text-sm">

                        <span className="text-[#81796d]">You Save</span>

                        <span className="font-semibold text-green-700">

                          ₹

                          {(

                            Number(form.compare_at_price) -

                            Number(form.price)

                          ).toLocaleString("en-IN")}

                        </span>

                      </div>



                      <div className="mt-2 flex justify-between text-sm">

                        <span className="text-[#81796d]">

                          Discount

                        </span>

                        <span>

                          {(

                            ((Number(form.compare_at_price) -

                              Number(form.price)) /

                              Number(form.compare_at_price)) *

                            100

                          ).toFixed(2)}

                          %

                        </span>

                      </div>



                      <div className="mt-3 flex justify-between border-t border-[#e9e0ce] pt-3">

                        <span className="font-semibold">

                          Final Selling Price

                        </span>

                        <span className="font-serif text-xl text-[#8b682e]">

                          ₹{Number(form.price).toLocaleString("en-IN")}

                        </span>

                      </div>

                    </div>

                  )}

              </section>





              {/* CLASSIFICATION */}

              <section className="border border-[#e9e4da] bg-white p-5 sm:p-7">

                <h2 className="font-serif text-xl text-[#29251f]">

                  Product Classification

                </h2>



                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">

                  <div>

                    <label className={labelClass}>Category</label>

                    <select

                      value={form.category}

                      onChange={(e) => updateField("category", e.target.value)}

                      className={inputClass}

                      disabled={loadingOptions}

                    >

                      <option value="">

                        {loadingOptions ? "Loading categories..." : "Select category"}

                      </option>

                      {categories.map((category) => (

                        <option key={category.id} value={category.name}>

                          {category.name}

                        </option>

                      ))}

                    </select>

                  </div>



                  <div>

                    <label className={labelClass}>Gender</label>

                    <select

                      value={form.gender}

                      onChange={(e) =>

                        updateField("gender", e.target.value as ProductForm["gender"])

                      }

                      className={inputClass}

                    >

                      <option value="for_her">For Her</option>

                      <option value="for_him">For Him</option>

                      <option value="unisex">Unisex</option>

                    </select>

                  </div>



                  <div className="sm:col-span-2">

                    <label className={labelClass}>Materials – Multiple Selection</label>

                    <select

                      multiple

                      value={materialIds}

                      disabled={loadingOptions}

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

                      className={`${inputClass} min-h-[130px]`}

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

            </div>



{/* RIGHT COLUMN */}

            <div className="space-y-6">



              {/* PRODUCT IMAGE */}

              <section className="border border-[#e9e4da] bg-white p-5">

                <h2 className="font-serif text-xl text-[#29251f]">

                  Product Image

                </h2>



                <label className="mt-5 flex min-h-[220px] cursor-pointer flex-col items-center justify-center border border-dashed border-[#cfc5b4] bg-[#faf9f6] p-4 text-center transition hover:border-[#a17d43]">



                  {preview || currentImage ? (

                    // eslint-disable-next-line @next/next/no-img-element

                    <img

                      src={preview || imageUrl(currentImage)}

                      alt="Product"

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

                    onChange={(e) =>

                      handleImage(e.target.files?.[0])

                    }

                  />

                </label>



                {newImage && (

                  <button

                    type="button"

                    onClick={() => {

                      setNewImage(null);

                      setPreview("");

                    }}

                    className="mt-3 text-xs text-red-600 underline"

                  >

                    Remove selected image

                  </button>

                )}

              </section>



              {/* EXISTING GALLERY & VIDEO */}
              {/* EXISTING GALLERY & VIDEO */}
              <section className="border border-[#e9e4da] bg-white p-5">

                <div className="flex items-center justify-between gap-3">
                    <div>
                    <h2 className="font-serif text-lg text-[#29251f]">
                        Existing Gallery & Video
                    </h2>

                    <p className="mt-1 text-xs text-[#928b7f]">
                        Saved media attached to this product.
                    </p>
                    </div>
                </div>

                <p className="mt-3 text-xs leading-5 text-[#928b7f]">
                    Saved media stays attached to this product. Add new gallery images or a video in the catalogue section.
                </p>
                <p className="mt-3 text-xs leading-5 text-[#928b7f]">Saved media stays attached to this product. Add new gallery images or a video in the catalogue section.</p>
                {existingImages.length > 0 ? (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {existingImages.map((item: any) => (
                      <div key={item.id} className="border border-[#eee8dc] p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imageUrl(item.image_path)} alt={item.alt_text || form.name} className="h-24 w-full object-contain" />
                        <p className="mt-1 text-[10px] text-[#8b8172]">{item.is_primary ? "Primary gallery image" : "Gallery image"}</p>
                      </div>
                    ))}
                  </div>
                ) : <p className="mt-4 text-xs text-[#a39b8e]">No additional gallery images saved.</p>}
                {existingVideos.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    {existingVideos.map((item: any) => <p key={item.id} className="break-all text-xs text-[#625d54]">{item.title || item.video_url || item.video_path}</p>)}
                  </div>
                ) : <p className="mt-2 text-xs text-[#a39b8e]">No product video saved.</p>}
              </section>

              {/* STATUS */}

              <section className="border border-[#e9e4da] bg-white p-5">

                <h2 className="font-serif text-xl text-[#29251f]">

                  Product Status

                </h2>



                <label className={`${labelClass} mt-5 block`}>

                  Visibility

                </label>



                <select

                  value={form.status}

                  onChange={(e) =>

                    updateField(

                      "status",

                      e.target.value as ProductForm["status"]

                    )

                  }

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

            {/* JEWELLERY CATALOGUE FIELDS */}
            <div className="lg:col-span-2">
              <JewelleryProductFields
                key={`catalogue-${productId}`}
                onChange={handleCatalogueChange}
                initialVariants={initialVariants}
                initialSpecifications={initialSpecifications}
                disabled={saving || mediaBusy}
              />
            </div>

          </div>



          {/* ACTIONS */}

          <div className="mt-7 flex flex-col-reverse justify-end gap-3 border-t border-[#e5dfd3] pt-6 sm:flex-row">

            <Link

              href="/admin/products"

              className="border border-[#dcd5c9] px-7 py-3 text-center text-xs font-semibold uppercase tracking-wider text-[#625d54] hover:bg-white"

            >

              Cancel

            </Link>



            <button

              type="submit"

              disabled={saving || mediaBusy}

              className="bg-[#29251f] px-8 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#a17d43] disabled:cursor-not-allowed disabled:opacity-50"

            >

              {saving ? "Updating Product..." : "Update Product"}

            </button>

          </div>

        </form>

      </div>

    </div>

  );

}

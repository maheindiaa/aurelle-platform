"use client";

import { useEffect, useMemo, useState } from "react";

export type JewelleryVariant = {
  sku: string;
  variant_name: string;
  purity: string;
  metal_color: string;
  size: string;
  price: string;
  compare_at_price: string;
  stock: string;
  status: "active" | "inactive";
  is_default: boolean;
  attributes: string;
};

export type JewellerySpecifications = {
  metal_type: string;
  gross_weight: string;
  net_weight: string;
  stone_type: string;
  stone_weight_carat: string;
  diamond_cut: string;
  diamond_clarity: string;
  diamond_color: string;
  dimensions: string;
  certification: string;
  care_instructions: string;
  additional_specs: string;
};

export type CatalogueMedia = {
  images: File[];
  videoFile: File | null;
  videoUrl: string;
};

export type JewelleryCataloguePayload = {
  variants: JewelleryVariant[];
  specifications: JewellerySpecifications;
  media: CatalogueMedia;
};

type Props = {
  onChange: (value: JewelleryCataloguePayload) => void;
  initialVariants?: Partial<JewelleryVariant>[];
  initialSpecifications?: Partial<JewellerySpecifications> | null;
  disabled?: boolean;
};

const emptyVariant = (): JewelleryVariant => ({
  sku: "", variant_name: "", purity: "", metal_color: "", size: "",
  price: "", compare_at_price: "", stock: "0", status: "active",
  is_default: false, attributes: "",
});

const emptySpecifications: JewellerySpecifications = {
  metal_type: "", gross_weight: "", net_weight: "", stone_type: "",
  stone_weight_carat: "", diamond_cut: "", diamond_clarity: "",
  diamond_color: "", dimensions: "", certification: "",
  care_instructions: "", additional_specs: "",
};

const inputClass = "mt-2 w-full border border-[#e6e0d5] bg-white px-3 py-2.5 text-sm text-[#29251f] outline-none focus:border-[#a17d43]";
const labelClass = "text-[10px] font-semibold uppercase tracking-[0.14em] text-[#81796d]";
const sectionClass = "border border-[#e9e4da] bg-white p-5 sm:p-7";

export default function JewelleryProductFields({ onChange, initialVariants, initialSpecifications, disabled = false }: Props) {
  const [variants, setVariants] = useState<JewelleryVariant[]>(() =>
    initialVariants?.length
      ? initialVariants.map((item) => ({ ...emptyVariant(), ...item, price: String(item.price ?? ""), compare_at_price: String(item.compare_at_price ?? ""), stock: String(item.stock ?? 0) }))
      : [emptyVariant()]
  );
  const [specifications, setSpecifications] = useState<JewellerySpecifications>({
    ...emptySpecifications,
    ...(initialSpecifications || {}),
  });
  const [images, setImages] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [mediaError, setMediaError] = useState("");

  useEffect(() => {
    onChange({ variants, specifications, media: { images, videoFile, videoUrl } });
  }, [variants, specifications, images, videoFile, videoUrl, onChange]);

  const imagePreviews = useMemo(() => images.map((file) => ({ file, url: URL.createObjectURL(file) })), [images]);
  useEffect(() => () => imagePreviews.forEach((item) => URL.revokeObjectURL(item.url)), [imagePreviews]);

  function updateVariant(index: number, key: keyof JewelleryVariant, value: string | boolean) {
    setVariants((current) => current.map((variant, i) => ({
      ...variant,
      ...(i === index ? { [key]: value } : {}),
      ...(key === "is_default" && value === true && i !== index ? { is_default: false } : {}),
    })));
  }

  function updateSpec(key: keyof JewellerySpecifications, value: string) {
    setSpecifications((current) => ({ ...current, [key]: value }));
  }

  function addImages(files: FileList | null) {
    if (!files) return;
    const selected = Array.from(files);
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    const invalid = selected.find((file) => !allowed.includes(file.type) || file.size > 5 * 1024 * 1024);
    if (invalid) {
      setMediaError("Images must be JPG, PNG or WEBP and each image must be at most 5 MB.");
      return;
    }
    setMediaError("");
    setImages((current) => [...current, ...selected].slice(0, 12));
  }

  function addVideo(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("video/") || file.size > 50 * 1024 * 1024) {
      setMediaError("Choose a valid video file up to 50 MB.");
      return;
    }
    setMediaError("");
    setVideoFile(file);
    setVideoUrl("");
  }

  return (
    <div className="space-y-6">
      <details className={`${sectionClass} group`}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">ELARVYN · PRODUCT DETAILS</p>
            <h2 className="mt-2 font-serif text-xl text-[#29251f]">Jewellery Specifications</h2>
            <p className="mt-1 text-xs text-[#928b7f]">Optional product-level details. Fill only what applies to this piece.</p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#e9e4da] text-lg text-[#a17d43] transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {([
            ["metal_type", "Metal Type", "e.g. Gold, Silver, Platinum"],
            ["gross_weight", "Gross Weight (g)", "e.g. 5.250"],
            ["net_weight", "Net Weight (g)", "e.g. 4.800"],
            ["stone_type", "Stone Type", "e.g. Diamond, Emerald"],
            ["stone_weight_carat", "Stone Weight (ct)", "e.g. 0.25"],
            ["diamond_cut", "Diamond Cut", "e.g. Round Brilliant"],
            ["diamond_clarity", "Diamond Clarity", "e.g. VS1"],
            ["diamond_color", "Diamond Colour", "e.g. G"],
            ["dimensions", "Dimensions", "e.g. 18 mm × 12 mm"],
            ["certification", "Certification", "e.g. BIS Hallmark / IGI"],
          ] as const).map(([key, label, placeholder]) => (
            <label key={key} className={labelClass}>{label}
              <input className={inputClass} value={specifications[key]} placeholder={placeholder} onChange={(e) => updateSpec(key, e.target.value)} disabled={disabled} />
            </label>
          ))}
          <label className={`${labelClass} sm:col-span-2 lg:col-span-3`}>Care Instructions
            <textarea rows={2} className={inputClass} value={specifications.care_instructions} onChange={(e) => updateSpec("care_instructions", e.target.value)} placeholder="Care and storage guidance" disabled={disabled} />
          </label>
          <label className={`${labelClass} sm:col-span-2 lg:col-span-3`}>Additional Specifications (JSON or plain text)
            <textarea rows={3} className={inputClass} value={specifications.additional_specs} onChange={(e) => updateSpec("additional_specs", e.target.value)} placeholder='e.g. {"occasion":"Wedding","finish":"High Polish"}' disabled={disabled} />
          </label>
        </div>
      </details>

      <details className={`${sectionClass} group`}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
          <div>
            <h2 className="font-serif text-xl text-[#29251f]">Product Variants</h2>
            <p className="mt-1 text-xs text-[#928b7f]">Add purchasable options such as ring size, purity or metal colour. Each variant has its own SKU, price and stock.</p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#e9e4da] text-lg text-[#a17d43] transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="mt-5">
          <button type="button" disabled={disabled} onClick={() => setVariants((current) => [...current, emptyVariant()])} className="border border-[#a17d43] px-4 py-2 text-xs font-semibold text-[#8b682e] hover:bg-[#faf7f0]">+ Add Variant</button>
        </div>
        <div className="mt-5 space-y-4">
          {variants.map((variant, index) => (
            <div key={index} className="border border-[#eee8dd] bg-[#fdfcf9] p-4">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8b682e]">Variant {index + 1}</p>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-[#625d54]"><input type="checkbox" checked={variant.is_default} onChange={(e) => updateVariant(index, "is_default", e.target.checked)} disabled={disabled} className="accent-[#a17d43]" /> Default</label>
                  {variants.length > 1 && <button type="button" disabled={disabled} onClick={() => setVariants((current) => current.filter((_, i) => i !== index))} className="text-xs text-red-600 underline">Remove</button>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {([
                  ["variant_name", "Variant Name", "e.g. 18K Yellow Gold / Size 12"],
                  ["sku", "Variant SKU", "e.g. ELA-RNG-18K-12"],
                  ["purity", "Purity", "e.g. 18K, 22K, 925"],
                  ["metal_color", "Metal Colour", "Yellow Gold / Rose Gold / White Gold"],
                  ["size", "Size", "e.g. 12, 14, 16 or 18 inch"],
                  ["price", "Selling Price (₹)", "0.00"],
                  ["compare_at_price", "MRP (₹)", "Optional"],
                  ["stock", "Variant Stock", "0"],
                  ["attributes", "Extra Attributes (JSON)", '{"finish":"Polished"}'],
                ] as const).map(([key, label, placeholder]) => (
                  <label key={key} className={labelClass}>{label}
                    <input className={inputClass} value={variant[key]} placeholder={placeholder} onChange={(e) => updateVariant(index, key, e.target.value)} disabled={disabled} />
                  </label>
                ))}
                <label className={labelClass}>Status
                  <select className={inputClass} value={variant.status} onChange={(e) => updateVariant(index, "status", e.target.value)} disabled={disabled}>
                    <option value="active">Active</option><option value="inactive">Inactive</option>
                  </select>
                </label>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-5 text-[#928b7f]">Tip: Keep the main product SKU and price in the existing Pricing & Inventory section for compatibility with the current catalogue. Variant SKUs must be unique.</p>
      </details>

      <details className={`${sectionClass} group`}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
          <div>
            <h2 className="font-serif text-xl text-[#29251f]">Product Gallery & Video</h2>
            <p className="mt-1 text-xs text-[#928b7f]">Add up to 12 additional product images and an optional video.</p>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#e9e4da] text-lg text-[#a17d43] transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="mt-5">

        {mediaError && <p className="mt-3 border border-red-200 bg-red-50 p-3 text-xs text-red-700">{mediaError}</p>}
        <label className="mt-5 block cursor-pointer border border-dashed border-[#cfc5b4] bg-[#faf9f6] p-6 text-center hover:border-[#a17d43]">
          <span className="block font-serif text-lg text-[#29251f]">Add gallery images</span>
          <span className="mt-1 block text-xs text-[#928b7f]">JPG, PNG, WEBP · up to 5 MB each · maximum 12</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="mt-4 block w-full text-xs" onChange={(e) => addImages(e.target.files)} disabled={disabled} />
        </label>
        {imagePreviews.length > 0 && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {imagePreviews.map((item, index) => <div key={`${item.file.name}-${index}`} className="relative border border-[#e9e4da] bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}<img src={item.url} alt={item.file.name} className="h-28 w-full object-contain" />
            <p className="mt-2 truncate text-[10px] text-[#625d54]">{item.file.name}</p>
            <button type="button" onClick={() => setImages((current) => current.filter((_, i) => i !== index))} className="mt-1 text-[10px] text-red-600 underline">Remove</button>
          </div>)}
        </div>}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className={labelClass}>Video URL (YouTube / Vimeo)
            <input className={inputClass} type="url" value={videoUrl} onChange={(e) => { setVideoUrl(e.target.value); if (e.target.value) setVideoFile(null); }} placeholder="https://www.youtube.com/watch?v=..." disabled={disabled} />
          </label>
          <label className={labelClass}>Or upload a video (max 50 MB)
            <input className={`${inputClass} file:mr-3 file:border-0 file:bg-[#f6f1e9] file:px-3 file:py-2`} type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => addVideo(e.target.files?.[0])} disabled={disabled || !!videoUrl} />
            {videoFile && <span className="mt-2 block text-[11px] text-[#625d54]">Selected: {videoFile.name}</span>}
          </label>
        </div>
        </div>
      </details>
    </div>
  );
}

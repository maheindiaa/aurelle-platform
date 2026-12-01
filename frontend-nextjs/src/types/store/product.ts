
export type ProductImage = {
  id: number | string;
  image_path: string;
  alt_text?: string | null;
  is_primary?: string | number;
  sort_order?: number;
};

export type ProductVideo = {
  id: number | string;
  title?: string | null;
  video_path?: string | null;
  video_url?: string | null;
  thumbnail_path?: string | null;
  sort_order?: number;
  status?: string;
};

export type ProductVariant = {
  id: number | string;
  sku?: string | null;
  variant_name?: string | null;
  purity?: string | null;
  metal_color?: string | null;
  size?: string | null;
  price?: string | number | null;
  compare_at_price?: string | number | null;
  stock?: string | number;
  status?: string;
  is_default?: string | number;
};

export type ProductSpecifications = {
  metal_type?: string | null;
  gross_weight?: string | null;
  net_weight?: string | null;
  stone_type?: string | null;
  stone_weight_carat?: string | null;
  diamond_cut?: string | null;
  diamond_clarity?: string | null;
  diamond_color?: string | null;
  dimensions?: string | null;
  certification?: string | null;
  care_instructions?: string | null;
  additional_specs?: string | null;
};

export type Product = {
  id: number | string;
  store_id?: number | string;
  name: string;
  slug: string;
  sku?: string | null;
  description?: string | null;
  category?: string | null;
  material?: string | null;
  gender?: string | null;
  price: string | number;
  compare_at_price?: string | number | null;
  stock: string | number;
  featured_image?: string | null;
  status: string;
  is_featured?: string | number;
  material_ids?: number[];
  variants?: ProductVariant[];
  specifications?: ProductSpecifications | null;
  images?: ProductImage[];
  videos?: ProductVideo[];
};

export type ProductListResponse = {
  status: string;
  message?: string;
  total?: number;
  data: Product[];
};

export type ProductDetailResponse = {
  status: string;
  message?: string;
  data: Product;
};

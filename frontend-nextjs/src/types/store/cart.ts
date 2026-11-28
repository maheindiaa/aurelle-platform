export type CartProduct = {
  id: number | string;
  name: string;
  slug?: string | null;
  sku?: string | null;
  image?: string | null;
  available_stock: number | string;
};

export type CartItem = {
  id: number | string;
  cart_id: number | string;
  product_id: number | string;
  quantity: number | string;
  unit_price: number | string;
  line_total: number;
  product: CartProduct | null;
};

export type CartResponse = {
  status: "success" | "error";
  message?: string;
  cart_token?: string;
  total_items?: number;
  subtotal?: number;
  data?: CartItem[];
};


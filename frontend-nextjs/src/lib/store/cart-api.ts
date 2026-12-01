
import type { CartResponse } from "@/types/store/cart";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

const CART_TOKEN_KEY = "elarvyn_cart_token";

function getSavedToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem(CART_TOKEN_KEY);
}

function saveToken(token?: string): void {
  if (typeof window !== "undefined" && token) {
    localStorage.setItem(CART_TOKEN_KEY, token);
  }
}

function clearToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(CART_TOKEN_KEY);
  }
}

/**
 * Create a new cart by requesting GET /api/cart/
 * without sending an old cart token.
 */
async function createFreshCart(): Promise<string> {
  clearToken();

  const response = await fetch(`${API_URL}/api/cart/`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const data: CartResponse = await response.json();

  if (!response.ok || !data.cart_token) {
    throw new Error(
      data.message || "Unable to create a new cart."
    );
  }

  saveToken(data.cart_token);

  return data.cart_token;
}

function isInvalidCartResponse(
  status: number,
  message?: string
): boolean {
  if (status !== 400 && status !== 404) {
    return false;
  }

  return /invalid cart token|cart not found/i.test(
    message || ""
  );
}

async function sendCartRequest(
  endpoint: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  token: string,
  body?: Record<string, unknown>
): Promise<Response> {
  return fetch(`${API_URL}/api/cart/${endpoint}`, {
    method,
    headers: {
      Accept: "application/json",
      "X-Cart-Token": token,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });
}

async function cartRequest(
  endpoint: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  body?: Record<string, unknown>
): Promise<CartResponse> {
  let token = getSavedToken();

  // If no token exists, create a fresh cart first.
  if (!token) {
    token = await createFreshCart();
  }

  let response = await sendCartRequest(
    endpoint,
    method,
    token,
    body
  );

  let data: CartResponse = await response.json();

  // If the saved token is invalid, create a new cart
  // and retry this request exactly once.
  if (
    !response.ok &&
    isInvalidCartResponse(response.status, data.message)
  ) {
    token = await createFreshCart();

    response = await sendCartRequest(
      endpoint,
      method,
      token,
      body
    );

    data = await response.json();
  }

  if (!response.ok || data.status !== "success") {
    throw new Error(data.message || "Cart request failed.");
  }

  saveToken(data.cart_token);

  if (method !== "GET" && typeof window !== "undefined") {
    window.dispatchEvent(new Event("elarvyn-cart-updated"));
  }

  return data;
}

export interface CouponApplyData {
  coupon_id: number;
  code: string;
  description?: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number | string;
  subtotal: number | string;
  discount_amount: number | string;
  total: number | string;
}

interface CouponApplyApiResponse {
  status: "success" | "error";
  message?: string;
  data?: CouponApplyData;
}

async function applyCouponRequest(
  code: string
): Promise<CouponApplyData> {
  // Ensure a valid cart token exists.
  await cartApi.get();

  const cartToken = getSavedToken();

  if (!cartToken) {
    throw new Error("Cart token is missing.");
  }

  const response = await fetch(`${API_URL}/api/coupons/apply`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Cart-Token": cartToken,
    },
    body: JSON.stringify({
      code: code.trim().toUpperCase(),
    }),
    cache: "no-store",
  });

  const result: CouponApplyApiResponse = await response.json();

  if (
    !response.ok ||
    result.status !== "success" ||
    !result.data
  ) {
    throw new Error(
      result.message || "Unable to apply coupon."
    );
  }

  return result.data;
}

export const cartApi = {
  get: () => cartRequest("", "GET"),

  add: (productId: number, quantity = 1) =>
    cartRequest("items", "POST", {
      product_id: productId,
      quantity,
    }),

  update: (itemId: number, quantity: number) =>
    cartRequest(`items/${itemId}`, "PUT", {
      quantity,
    }),

  remove: (itemId: number) =>
    cartRequest(`items/${itemId}`, "DELETE"),

  applyCoupon: (code: string) =>
    applyCouponRequest(code),
};

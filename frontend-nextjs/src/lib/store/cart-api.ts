import type { CartResponse } from "@/types/store/cart";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

const CART_TOKEN_KEY = "elarvyn_cart_token";

function getSavedToken(): string | null {
  return localStorage.getItem(CART_TOKEN_KEY);
}

function saveToken(token?: string): void {
  if (token) {
    localStorage.setItem(CART_TOKEN_KEY, token);
  }
}

async function cartRequest(
  endpoint: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  body?: Record<string, unknown>
): Promise<CartResponse> {
  let token = getSavedToken();

  if (!token) {
    const initialResponse = await fetch(`${API_URL}/api/cart/`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    const initialData: CartResponse = await initialResponse.json();

    if (!initialResponse.ok || !initialData.cart_token) {
      throw new Error(
        initialData.message || "Unable to create cart."
      );
    }

    saveToken(initialData.cart_token);
    token = initialData.cart_token;
  }

  // Explicitly guarantee a non-null token.
  const cartToken = token;

  if (!cartToken) {
    throw new Error("Cart token is missing.");
  }

  const response = await fetch(`${API_URL}/api/cart/${endpoint}`, {
    method,
    headers: {
      Accept: "application/json",
      "X-Cart-Token": cartToken,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });

  const data: CartResponse = await response.json();

  if (!response.ok || data.status !== "success") {
    throw new Error(data.message || "Cart request failed.");
  }

  saveToken(data.cart_token);

  return data;
}

export const cartApi = {
  get: () => cartRequest("", "GET"),

  add: (productId: number, quantity = 1) =>
    cartRequest("items", "POST", {
      product_id: productId,
      quantity,
    }),

  update: (itemId: number, quantity: number) =>
    cartRequest(`items/${itemId}`, "PUT", { quantity }),

  remove: (itemId: number) =>
    cartRequest(`items/${itemId}`, "DELETE"),
};

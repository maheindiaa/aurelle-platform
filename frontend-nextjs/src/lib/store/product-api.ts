import type {
  Product,
  ProductDetailResponse,
  ProductListResponse,
} from "@/types/store/product";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

async function fetchJson<T>(
  url: string,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function getProductBySlug(
  slug: string,
  signal?: AbortSignal
): Promise<Product> {
  const listing = await fetchJson<ProductListResponse>(
    `${API_BASE_URL}/api/products`,
    signal
  );

  if (
    listing.status !== "success" ||
    !Array.isArray(listing.data)
  ) {
    throw new Error("Unable to load product collection.");
  }

  const selected = listing.data.find(
    (item) =>
      item.slug?.toLowerCase() === slug.toLowerCase() &&
      item.status === "active"
  );

  if (!selected) {
    throw new Error("This product is currently unavailable.");
  }

  const details = await fetchJson<ProductDetailResponse>(
    `${API_BASE_URL}/api/products/${selected.id}`,
    signal
  );

  if (details.status !== "success" || !details.data) {
    throw new Error("Unable to load product details.");
  }

  return details.data;
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMediaUrl } from "@/lib/store/media";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

type RecommendedProduct = {
  id: number | string;
  name: string;
  slug: string;
  price: string | number;
  featured_image?: string | null;
  status: string;
  is_featured?: string | number;
};

type Props = {
  excludeProductIds?: number[];
};

export default function CartRecommendations({
  excludeProductIds = [],
}: Props) {
  const [products, setProducts] = useState<RecommendedProduct[]>([]);
  const [loading, setLoading] = useState(true);

  // Stable dependency, even when parent creates a new array.
  const excludedIdsKey = excludeProductIds.join(",");

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecommendations() {
      try {
        setLoading(true);

        const response = await fetch(
          `${API_BASE_URL}/api/products`,
          {
            cache: "no-store",
            signal: controller.signal,
            headers: { Accept: "application/json" },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load recommendations.");
        }

        const result = await response.json();

        if (
          result.status !== "success" ||
          !Array.isArray(result.data)
        ) {
          throw new Error("Invalid product response.");
        }

        const excludedIds = excludedIdsKey
          .split(",")
          .filter(Boolean)
          .map(Number);

        const activeProducts: RecommendedProduct[] =
          result.data.filter(
            (product: RecommendedProduct) =>
              product.status === "active" &&
              Number(product.price) > 0 &&
              !excludedIds.includes(Number(product.id))
          );

        const featured = activeProducts.filter(
          (product) => Number(product.is_featured) === 1
        );

        const others = activeProducts.filter(
          (product) => Number(product.is_featured) !== 1
        );

        setProducts([...featured, ...others].slice(0, 4));
      } catch (error) {
        if (
          error instanceof Error &&
          error.name !== "AbortError"
        ) {
          console.error(
            "Cart recommendations:",
            error.message
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadRecommendations();

    return () => controller.abort();
  }, [excludedIdsKey]);

  const formatPrice = (price: string | number) =>
    `₹${Number(price).toLocaleString("en-IN")}`;

  if (loading || products.length === 0) {
    return null;
  }

  return (
    <section className="mt-24 border-t border-[#ded5c8] pt-16">
      <div className="text-center">
        <p className="text-[10px] tracking-[0.35em] text-[#a17c43]">
          CURATED FOR YOU
        </p>

        <h2 className="mt-4 font-serif text-3xl sm:text-4xl">
          You May Also Like
        </h2>

        <p className="mt-3 text-sm text-[#82786d]">
          Discover more timeless pieces from ELARVYN.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-7">
        {products.map((product) => (
          <article key={product.id} className="group">
            <Link href={`/products/${product.slug}`}>
              <div className="relative aspect-[4/5] overflow-hidden bg-[#eee8de]">
                {product.featured_image ? (
                  <img
                    src={getMediaUrl(product.featured_image)}
                    alt={product.name}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-serif text-4xl text-[#a17c43]">
                    E
                  </div>
                )}
              </div>

              <h3 className="mt-4 font-serif text-base leading-snug text-[#211a14] sm:text-lg">
                {product.name}
              </h3>

              <p className="mt-2 text-sm text-[#71675c]">
                {formatPrice(product.price)}
              </p>
            </Link>

            <Link
              href={`/products/${product.slug}`}
              className="mt-4 inline-block border-b border-[#a17c43] pb-1 text-[9px] tracking-[0.18em] text-[#a17c43]"
            >
              VIEW PRODUCT
            </Link>
          </article>
        ))}
      </div>

      <div className="mt-12 text-center">
        <Link
          href="/products"
          className="inline-block border border-[#a17c43] px-10 py-4 text-[10px] tracking-[0.2em] text-[#211a14] transition hover:bg-[#211a14] hover:text-white"
        >
          EXPLORE ALL JEWELLERY
        </Link>
      </div>
    </section>
  );
}

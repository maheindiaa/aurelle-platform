
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/store/product";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

type ProductListResponse = {
  status: string;
  data: Product[];
};


type ProductRecord = Omit<Product, "category"> & {
  category?: string | { name?: string };
  category_name?: string;
  category_id?: string | number;
  created_at?: string;
  status?: string;
};


type Props = {
  product: Product;
};


function getCategory(product: ProductRecord): string {
  const category: unknown = product.category;

  if (typeof category === "string") {
    return category.toLowerCase();
  }

  if (
    category !== null &&
    typeof category === "object" &&
    "name" in category &&
    typeof category.name === "string"
  ) {
    return category.name.toLowerCase();
  }

  return String(
    product.category_name ?? product.category_id ?? ""
  ).toLowerCase();
}


function getImageUrl(image?: string | null): string {
  if (!image) return "";

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  return `${API_BASE_URL}/${image.replace(/^\/+/, "")}`;
}

function formatPrice(price: Product["price"]): string {
  const amount = Number(price);

  if (!Number.isFinite(amount)) return "Price on request";

  return amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function ProductCard({ product }: { product: Product }) {
  const item = product as ProductRecord;

  return (
    <article className="group min-w-0">
      <Link
        href={`/products/${product.slug}`}
        className="block"
        aria-label={`View ${product.name}`}
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-[#eee7dc]">
          {product.featured_image ? (
            <img
              src={getImageUrl(product.featured_image)}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="font-serif text-sm text-[#a17c43]">
                ELARVYN
              </span>
            </div>
          )}

          <span className="absolute bottom-3 left-3 bg-[#f8f5ef]/90 px-3 py-2 text-[9px] tracking-[0.16em] text-[#211a14] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            VIEW PIECE
          </span>
        </div>

        <div className="pt-4">
          <p className="line-clamp-1 font-serif text-base text-[#211a14] sm:text-lg">
            {product.name}
          </p>

          <p className="mt-2 text-xs tracking-wide text-[#6f6255]">
            {formatPrice(product.price)}
          </p>
        </div>
      </Link>
    </article>
  );
}

function RecommendationSection({
  title,
  subtitle,
  products,
}: {
  title: string;
  subtitle: string;
  products: Product[];
}) {
  if (!products.length) return null;

  return (
    <section className="border-t border-[#e5ddd1] px-5 py-14 sm:px-8 sm:py-16 lg:px-16">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] tracking-[0.3em] text-[#a17c43]">
              ELARVYN · FINE JEWELLERY HOUSE
            </p>

            <h2 className="mt-3 font-serif text-3xl font-normal text-[#211a14] sm:text-4xl">
              {title}
            </h2>

            <p className="mt-3 text-xs text-[#82786d]">
              {subtitle}
            </p>
          </div>

          <Link
            href="/products"
            className="w-fit border-b border-[#a17c43] pb-1 text-[10px] tracking-[0.16em] text-[#8b6b3d] transition hover:text-[#211a14]"
          >
            DISCOVER MORE
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
          {products.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ProductRecommendations({ product }: Props) {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProducts() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/products`, {
          cache: "no-store",
          signal: controller.signal,
          headers: {
            Accept: "application/json",
          },
        });

        if (!response.ok) return;

        const result: ProductListResponse = await response.json();

        if (result.status === "success" && Array.isArray(result.data)) {
          setProducts(result.data);
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Product recommendations failed:", error);
        }
      }
    }

    fetchProducts();

    return () => controller.abort();
  }, []);

  const recommendations = useMemo(() => {
    const current = product as ProductRecord;
    const currentId = String(product.id);
    const currentCategory = getCategory(current);

    const activeProducts = products.filter((item) => {
      const record = item as ProductRecord;

      return (
        String(item.id) !== currentId &&
        record.status === "active"
      );
    });

    const categoryProducts = activeProducts.filter((item) => {
      const record = item as ProductRecord;

      return (
        currentCategory !== "" &&
        getCategory(record) === currentCategory
      );
    });

    const related = categoryProducts.slice(0, 4);

    const relatedIds = new Set(related.map((item) => String(item.id)));

    const similar = activeProducts
      .filter((item) => !relatedIds.has(String(item.id)))
      .slice(0, 4);

    const newArrivals = [...activeProducts]
      .sort((a, b) => {
        const dateA = new Date(
          (a as ProductRecord).created_at ?? 0
        ).getTime();

        const dateB = new Date(
          (b as ProductRecord).created_at ?? 0
        ).getTime();

        return dateB - dateA;
      })
      .slice(0, 4);

    return {
      related,
      similar,
      newArrivals,
    };
  }, [products, product]);

  return (
    <div>
      <RecommendationSection
        title="You May Also Like"
        subtitle="Discover more pieces from this collection."
        products={recommendations.related}
      />

      <RecommendationSection
        title="Similar Pieces"
        subtitle="Explore jewellery with a similar sense of elegance."
        products={recommendations.similar}
      />

      <RecommendationSection
        title="New Arrivals"
        subtitle="Discover the latest additions to ELARVYN."
        products={recommendations.newArrivals}
      />
    </div>
  );
}


"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import ProductInfo from "@/components/store/product/ProductInfo";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Product = {
  id: number;
  name: string;
  slug: string;
  sku?: string;
  description?: string | null;
  category?: string | null;
  material?: string | null;
  price: string | number;
  compare_at_price?: string | number | null;
  stock: string | number;
  featured_image?: string | null;
  status: string;
};

type ApiResponse = {
  status: string;
  data: Product[];
};

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProduct() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_BASE_URL}/api/products`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load product details.");
        }

        const result: ApiResponse = await response.json();

        if (result.status !== "success" || !Array.isArray(result.data)) {
          throw new Error("Invalid product response.");
        }

        const selectedProduct = result.data.find(
          (item) => item.slug === slug && item.status === "active"
        );

        if (!selectedProduct) {
          throw new Error("This product is currently unavailable.");
        }

        setProduct(selectedProduct);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (slug) {
      fetchProduct();
    }

    return () => controller.abort();
  }, [slug]);

  function getImageUrl(path?: string | null) {
    if (!path) return "";

    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    return `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;
  }

  function formatPrice(price: string | number) {
    return `₹${Number(price).toLocaleString("en-IN")}`;
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8f5ef]">
        <Header />

        <div className="flex min-h-[60vh] items-center justify-center">
          <p className="font-serif text-xl text-[#a17c43]">
            Discovering your jewellery...
          </p>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen bg-[#f8f5ef]">
        <Header />

        <section className="flex min-h-[65vh] flex-col items-center justify-center px-6 text-center">
          <p className="text-xs tracking-[0.35em] text-[#a17c43]">
            ELARVYN COLLECTION
          </p>

          <h1 className="mt-6 font-serif text-4xl font-normal text-[#211a14]">
            Product Unavailable
          </h1>

          <p className="mt-4 max-w-md text-sm leading-7 text-[#82786d]">
            {error || "This jewellery piece could not be found."}
          </p>

          <Link
            href="/products"
            className="mt-8 border border-[#a17c43] px-8 py-4 text-xs tracking-[0.2em] text-[#211a14] transition hover:bg-[#a17c43] hover:text-white"
          >
            RETURN TO COLLECTION
          </Link>
        </section>
      </main>
    );
  }

  const image = getImageUrl(product.featured_image);
  const inStock = Number(product.stock) > 0;
  const hasDiscount =
    Number(product.compare_at_price) > Number(product.price);

  return (
    <main className="min-h-screen bg-[#f8f5ef] pt-28 text-[#211a14]">
      <Header variant="inner" />

      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-16"

      >
        <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.16em] text-[#8b8175]">
          <Link href="/" className="transition hover:text-[#a17c43]">
            HOME
          </Link>

          <span>/</span>

          <Link href="/products" className="transition hover:text-[#a17c43]">
            COLLECTION
          </Link>

          <span>/</span>

          <span className="text-[#a17c43]">
            {product.name.toUpperCase()}
          </span>
        </div>
      </nav>

      {/* Product Section */}
      <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-5 pb-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:px-16">

        {/* Product Image */}
        <div className="min-w-0">
          <div className="relative aspect-[4/5] overflow-hidden bg-[#eee8de]">
            {image ? (
              <img
                src={image}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <span className="font-serif text-8xl text-[#a17c43]">
                  E
                </span>
              </div>
            )}

            <span className="absolute left-5 top-5 bg-[#f8f5ef]/90 px-4 py-2 text-[9px] tracking-[0.2em] text-[#8b7657]">
              ELARVYN EXCLUSIVE
            </span>
          </div>

          <p className="mt-4 text-center text-[10px] tracking-[0.2em] text-[#958879]">
            CRAFTED TO BE TREASURED
          </p>
        </div>

        {/* Product Information */}
        <div className="flex flex-col justify-center py-3 lg:py-10">
          <p className="text-[10px] tracking-[0.35em] text-[#a17c43]">
            ELARVYN · FINE JEWELLERY HOUSE
          </p>

          <p className="mt-8 text-[10px] uppercase tracking-[0.25em] text-[#928477]">
            {product.category || "Fine Jewellery"}
          </p>

          <h1 className="mt-4 font-serif text-4xl font-normal leading-tight tracking-wide sm:text-5xl lg:text-[54px]">
            {product.name}
          </h1>

          {product.sku && (
            <p className="mt-4 text-[10px] tracking-[0.15em] text-[#928477]">
              PRODUCT CODE: {product.sku}
            </p>
          )}

          {/* Price */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <span className="font-serif text-2xl">
              {formatPrice(product.price)}
            </span>

            {hasDiscount && (
              <>
                <span className="text-sm text-[#a69b8d] line-through">
                  {formatPrice(product.compare_at_price || 0)}
                </span>

                <span className="border border-[#a17c43]/40 px-2 py-1 text-[9px] tracking-wider text-[#a17c43]">
                  SPECIAL PRICE
                </span>
              </>
            )}
          </div>

          <div className="my-8 h-px w-full bg-[#ded5c8]" />

          {/* Description */}
          <div>
            <h2 className="mb-3 text-[10px] tracking-[0.25em] text-[#a17c43]">
              THE STORY
            </h2>

            <p className="whitespace-pre-line text-sm leading-8 text-[#71675c]">
              {product.description ||
                "A timeless expression of elegance, thoughtfully selected for the ELARVYN collection."}
            </p>
          </div>

          {/* Specifications */}
          <div className="mt-9 border-y border-[#ded5c8] py-6">
            <h2 className="mb-5 text-[10px] tracking-[0.25em] text-[#a17c43]">
              PRODUCT DETAILS
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#928477]">Material</span>
                <span className="text-right">
                  {product.material || "Not specified"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-[#928477]">Category</span>
                <span className="text-right">
                  {product.category || "Fine Jewellery"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-[#928477]">Availability</span>

                <span
                  className={
                    inStock
                      ? "text-green-700"
                      : "text-red-700"
                  }
                >
                  {inStock ? "In Stock" : "Out of Stock"}
                </span>
              </div>
            </div>
          </div>

          {/* Brand Message */}
          <div className="mt-7 flex items-start gap-4 bg-[#f0ebe2] p-5">
            <span className="mt-1 text-lg text-[#a17c43]">✧</span>

            <div>
              <p className="text-xs tracking-wide">
                A timeless choice
              </p>

              <p className="mt-2 text-xs leading-6 text-[#82786d]">
                Discover jewellery designed to celebrate your most
                meaningful moments.
              </p>
            </div>
          </div>

          <Link
            href="/products"
            className="mt-8 flex w-full items-center justify-center border border-[#a17c43] px-8 py-5 text-[10px] tracking-[0.25em] transition duration-300 hover:bg-[#a17c43] hover:text-white"
          >
            EXPLORE MORE JEWELLERY
          </Link>

          <p className="mt-7 text-center font-serif text-sm italic tracking-wide text-[#a17c43]">
            Timeless by design. Eternal by nature.
          </p>
        </div>
      </section>

      {/* Brand Promise */}
      <section className="border-t border-[#e5ddd1] bg-[#f1ece3] px-5 py-12 sm:px-8 lg:px-16">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-8 text-center sm:grid-cols-3">
          <div>
            <p className="font-serif text-lg text-[#a17c43]">01</p>
            <h3 className="mt-3 text-[10px] tracking-[0.2em]">
              TIMELESS DESIGN
            </h3>
            <p className="mt-2 text-xs text-[#928477]">
              Elegance beyond seasons.
            </p>
          </div>

          <div>
            <p className="font-serif text-lg text-[#a17c43]">02</p>
            <h3 className="mt-3 text-[10px] tracking-[0.2em]">
              THOUGHTFUL DETAILS
            </h3>
            <p className="mt-2 text-xs text-[#928477]">
              Every detail matters.
            </p>
          </div>

          <div>
            <p className="font-serif text-lg text-[#a17c43]">03</p>
            <h3 className="mt-3 text-[10px] tracking-[0.2em]">
              LASTING ELEGANCE
            </h3>
            <p className="mt-2 text-xs text-[#928477]">
              Made to be treasured.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";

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

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/products`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load products.");
        }

        const result: ApiResponse = await response.json();

        if (result.status !== "success" || !Array.isArray(result.data)) {
          throw new Error("Invalid product response.");
        }

        setProducts(
          result.data.filter((product) => product.status === "active")
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const categories = useMemo(() => {
    const values = products
      .map((product) => product.category?.trim())
      .filter((value): value is string => Boolean(value));

    return ["All", ...Array.from(new Set(values)).sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        (product.sku || "").toLowerCase().includes(query) ||
        (product.category || "").toLowerCase().includes(query);

      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    });

    if (sort === "low") {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "high") {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else {
      result.sort((a, b) => b.id - a.id);
    }

    return result;
  }, [products, search, category, sort]);

  const groupedProducts = useMemo(() => {
    const groups: Record<string, Product[]> = {};

    filteredProducts.forEach((product) => {
      const name = product.category?.trim() || "Other Creations";

      if (!groups[name]) {
        groups[name] = [];
      }

      groups[name].push(product);
    });

    return Object.entries(groups).sort(([a, productsA], [b, productsB]) => {
      const priceA = Math.min(
        ...productsA.map((product) =>
          Number(String(product.price).replace(/[^\d.-]/g, ""))
        )
      );

      const priceB = Math.min(
        ...productsB.map((product) =>
          Number(String(product.price).replace(/[^\d.-]/g, ""))
        )
      );

      if (sort === "low") return priceA - priceB;
      if (sort === "high") return priceB - priceA;

      return a.localeCompare(b);
    });
  }, [filteredProducts, sort]);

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

  function categoryId(name: string) {
    return `category-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  }

  return (
    <main className="min-h-screen bg-[#f8f6f1] text-[#211a14]">
      <Header variant="inner" />

      {/* Collection Hero */}
      <section className="border-b border-[#e8dfd2] bg-[#f1ece3] px-5 pb-12 pt-36 text-center sm:pb-16 sm:pt-40">
        <p className="mb-5 text-[10px] font-medium uppercase tracking-[0.38em] text-[#a17c43]">
          The ELARVYN Collection
        </p>

        <h1 className="font-serif text-4xl font-normal tracking-tight sm:text-5xl md:text-6xl">
          Discover Fine Jewellery
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#817568]">
          Exceptional creations, thoughtfully crafted to celebrate
          life's most beautiful moments.
        </p>

        <div className="mx-auto mt-8 h-px w-16 bg-[#b18b52]" />
      </section>

      {/* Collection Content */}
      <section className="mx-auto max-w-[1600px] px-5 py-10 sm:px-8 lg:px-12 lg:py-14">

        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-8 w-full px-0 py-2"
        >
          <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.16em] text-[#8b8175]">
            <Link href="/" className="transition hover:text-[#a17c43]">
              HOME
            </Link>

            <span>/</span>

            <Link
              href="/products"
              className="transition hover:text-[#a17c43]"
            >
              COLLECTION
            </Link>

            <span>/</span>

            <span className="text-[#a17c43]">
              ALL JEWELLERY
            </span>
          </div>
        </nav>

        {/* Category Navigation */}
        <div className="mb-10 border-b border-[#e5ddd1] pb-5">
          <p className="mb-5 text-[10px] uppercase tracking-[0.25em] text-[#9a7950]">
            Explore the collection
          </p>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={`shrink-0 border px-5 py-3 text-[11px] uppercase tracking-[0.15em] transition duration-300 ${
                  category === item
                    ? "border-[#211a14] bg-[#211a14] text-white"
                    : "border-[#ded5c8] bg-transparent text-[#62584d] hover:border-[#a17c43] hover:text-[#a17c43]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Search and Sorting */}
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#9a7950]">
              ELARVYN / Jewellery
            </p>

            <h2 className="mt-2 font-serif text-2xl font-normal sm:text-3xl">
              {category === "All" ? "All Creations" : category}
            </h2>

            <p className="mt-2 text-xs text-[#82786d]">
              {loading
                ? "Discovering our collection..."
                : `${filteredProducts.length} exquisite creations`}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search jewellery..."
              className="min-w-0 border border-[#ded5c8] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#a17c43] sm:w-64"
            />

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="border border-[#ded5c8] bg-white px-4 py-3 text-sm outline-none focus:border-[#a17c43]"
            >
              <option value="newest">Newest First</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="py-28 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#d8c6a8] border-t-[#9a7139]" />
            <p className="mt-5 text-xs uppercase tracking-[0.2em] text-[#82786d]">
              Curating your experience
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="py-20 text-center">
            <p className="font-serif text-2xl text-[#211a14]">
              Something went wrong
            </p>
            <p className="mt-3 text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="py-28 text-center">
            <p className="font-serif text-3xl">No creations found</p>
            <p className="mt-3 text-sm text-[#82786d]">
              Try another search or explore a different category.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setCategory("All");
              }}
              className="mt-6 border-b border-[#a17c43] pb-1 text-xs uppercase tracking-[0.15em] text-[#a17c43]"
            >
              View all jewellery
            </button>
          </div>
        )}

        {/* Category-wise Product Sections */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="space-y-20">
            {groupedProducts.map(([groupName, groupProducts]) => (
              <section
                key={groupName}
                id={categoryId(groupName)}
                className="scroll-mt-36"
              >
                <div className="mb-7 flex items-end justify-between border-b border-[#e5ddd1] pb-4">
                  <div>
                    <p className="mb-2 text-[10px] uppercase tracking-[0.28em] text-[#a17c43]">
                      The collection
                    </p>

                    <h3 className="font-serif text-3xl font-normal sm:text-4xl">
                      {groupName}
                    </h3>
                  </div>

                  <span className="text-xs text-[#82786d]">
                    {groupProducts.length} {groupProducts.length === 1 ? "Piece" : "Pieces"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
                  {groupProducts.map((product) => {
                    const image = getImageUrl(product.featured_image);

                    return (
                      <Link
                        href={`/products/${product.slug}`}
                        key={product.id}
                        className="group block"
                      >
                        {/* Product Image */}
                        <div className="relative aspect-[4/5] overflow-hidden bg-[#eee8de]">
                          {image ? (
                            <img
                              src={image}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <div className="text-center">
                                <span className="font-serif text-5xl text-[#b18b52]">
                                  E
                                </span>
                                <p className="mt-3 text-[8px] uppercase tracking-[0.3em] text-[#a18c70]">
                                  ELARVYN
                                </p>
                              </div>
                            </div>
                          )}

                          <div className="pointer-events-none absolute inset-0 bg-black/0 transition duration-500 group-hover:bg-black/[0.04]" />

                          <span className="absolute bottom-0 left-0 right-0 translate-y-full bg-[#211a14]/90 py-3 text-center text-[9px] uppercase tracking-[0.25em] text-white transition-transform duration-500 group-hover:translate-y-0">
                            Discover piece
                          </span>
                        </div>

                        {/* Product Details */}
                        <div className="pt-4">
                          <p className="mb-2 text-[9px] uppercase tracking-[0.23em] text-[#a17c43]">
                            {product.category || "Fine Jewellery"}
                          </p>

                          <h4 className="line-clamp-2 font-serif text-base font-normal leading-snug text-[#211a14] transition-colors group-hover:text-[#a17c43] sm:text-lg">
                            {product.name}
                          </h4>

                          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-sm font-medium text-[#211a14]">
                              {formatPrice(product.price)}
                            </span>

                            {Number(product.compare_at_price) >
                              Number(product.price) && (
                              <span className="text-xs text-[#9b9185] line-through">
                                {formatPrice(product.compare_at_price || 0)}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      {/* Collection Footer Message */}
      {!loading && !error && filteredProducts.length > 0 && (
        <section className="border-t border-[#e5ddd1] bg-[#f1ece3] px-5 py-16 text-center sm:py-20">
          <p className="text-[10px] uppercase tracking-[0.35em] text-[#a17c43]">
            The Art of Fine Jewellery
          </p>

          <h2 className="mt-5 font-serif text-3xl font-normal sm:text-4xl">
            Timeless by Design.
          </h2>

          <p className="mt-3 font-serif text-xl italic text-[#8b7965]">
            Eternal by Nature.
          </p>
        </section>
      )}
    </main>
  );
}

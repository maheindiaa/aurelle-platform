import Header from "@/components/Header";

export const dynamic = "force-dynamic";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type CollectionProduct = {
  id: string | number;
  name: string;
  sku: string;
  price: string | number;
  featured_image?: string | null;
};

type Collection = {
  id: string | number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  products: CollectionProduct[];
  product_count: number;
};

type CollectionResponse = {
  status: string;
  data: Collection;
};

function mediaUrl(path?: string | null) {
  if (!path) return "";

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

function formatPrice(price: string | number) {
  return `₹${Number(price).toLocaleString("en-IN")}`;
}

async function getCollection(slug: string): Promise<Collection | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/collections/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );

    if (!response.ok) return null;

    const result: CollectionResponse = await response.json();

    if (result.status !== "success" || !result.data) {
      return null;
    }

    return result.data;
  } catch (error) {
    console.error("Collection API error:", error);
    return null;
  }
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = await getCollection(slug);

  if (!collection) {
    return (
      <main className="min-h-screen bg-[#f6f1e9] text-[#17120e]">
        <Header />
        <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
          <p className="mb-4 text-xs tracking-[5px] text-[#b18b55]">
            ELARVYN COLLECTIONS
          </p>
          <h1 className="font-serif text-4xl">
            Collection Not Found
          </h1>
          <p className="mt-4 text-sm text-[#81766a]">
            This collection may be unavailable or inactive.
          </p>
          <a
            href="/"
            className="mt-8 border border-[#b18b55] px-8 py-3 text-xs tracking-[2px]"
          >
            RETURN HOME
          </a>
        </div>
      </main>
    );
  }

  const bannerImage =
    mediaUrl(collection.image) ||
    "https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=2000&q=90";

  return (
    <main className="min-h-screen bg-[#f6f1e9] text-[#17120e]">
      <Header />

      {/* COLLECTION HERO */}
      <section className="relative flex min-h-[480px] items-center overflow-hidden bg-[#17120e] pt-28">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${bannerImage}")` }}
        />

        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/10" />

        <div className="relative z-10 mx-auto w-full max-w-[1400px] px-8 py-20 text-white md:px-16">
          <p className="mb-5 text-[10px] tracking-[5px] text-[#e3c38e]">
            THE ELARVYN COLLECTION
          </p>

          <h1 className="max-w-3xl font-serif text-5xl font-normal leading-tight md:text-7xl">
            {collection.name}
          </h1>

          <p className="mt-6 max-w-xl text-sm leading-8 text-white/80 md:text-base">
            {collection.description ||
              "Discover timeless creations from ELARVYN."}
          </p>

          <div className="mt-8 h-px w-20 bg-[#c9a875]" />

          <p className="mt-5 text-[10px] tracking-[3px] text-[#e3c38e]">
            CRAFTED TO BE TREASURED FOREVER
          </p>
        </div>
      </section>

      {/* COLLECTION INTRO */}
      <section className="px-6 py-20 text-center md:py-24">
        <p className="mb-4 text-[10px] tracking-[4px] text-[#a17c49]">
          CURATED WITH DISTINCTION
        </p>

        <h2 className="font-serif text-4xl md:text-5xl">
          Discover the Collection
        </h2>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#81766a]">
          A considered selection of exceptional jewellery,
          designed to celebrate beauty, craftsmanship and individuality.
        </p>

        <p className="mt-7 text-[10px] tracking-[2px] text-[#a17c49]">
          {collection.product_count} SIGNATURE CREATIONS
        </p>
      </section>

      {/* COLLECTION PRODUCTS */}
      <section className="mx-auto max-w-[1500px] px-6 pb-24 md:px-12">
        <div className="mb-10 flex items-center justify-between border-b border-[#d9cbb8] pb-5">
          <h2 className="font-serif text-2xl">
            The Jewellery Edit
          </h2>

          <span className="text-[10px] tracking-[2px] text-[#81766a]">
            {collection.products.length} PRODUCTS
          </span>
        </div>

        {collection.products.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {collection.products.map((product, index) => {
              const productImage = mediaUrl(product.featured_image);

              return (
                <article key={product.id} className="group">
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#e9e1d6]">
                    {productImage ? (
                      <img
                        src={productImage}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-[#81766a]">
                        Image coming soon
                      </div>
                    )}

                    <span className="absolute left-4 top-4 bg-[#f6f1e9] px-3 py-2 text-[9px] tracking-[2px]">
                      ELARVYN
                    </span>
                  </div>

                  <div className="pt-5">
                    <p className="mb-2 text-[9px] tracking-[2px] text-[#a17c49]">
                      SIGNATURE PIECE {String(index + 1).padStart(2, "0")}
                    </p>

                    <h3 className="font-serif text-xl">
                      {product.name}
                    </h3>

                    <p className="mt-2 text-[10px] tracking-[1px] text-[#81766a]">
                      SKU: {product.sku}
                    </p>

                    <p className="mt-4 text-sm">
                      {formatPrice(product.price)}
                    </p>

                    <a
                      href="/products"
                      className="mt-5 inline-block border-b border-[#b18b55] pb-2 text-[10px] tracking-[2px] transition-colors hover:text-[#a17c49]"
                    >
                      DISCOVER THIS PIECE →
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="py-16 text-center text-sm text-[#81766a]">
            Products will be added to this collection soon.
          </p>
        )}
      </section>

      {/* BRAND SIGNATURE */}
      <section className="bg-[#17120e] px-6 py-20 text-center text-[#f6f1e9]">
        <p className="mb-5 text-[10px] tracking-[4px] text-[#c9a875]">
          THE HOUSE OF ELARVYN
        </p>

        <h2 className="font-serif text-4xl md:text-5xl">
          Timeless by Design.
          <br />
          Eternal by Nature.
        </h2>

        <a
          href="/products"
          className="mt-9 inline-block border border-[#c9a875] px-9 py-4 text-[10px] tracking-[2px] text-[#e7d1a9] transition-colors hover:bg-[#c9a875] hover:text-[#17120e]"
        >
          EXPLORE ALL JEWELLERY
        </a>
      </section>
    </main>
  );
}

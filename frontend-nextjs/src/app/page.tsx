import Header from "@/components/Header";
import CampaignSlider from "@/components/CampaignSlider";

export const dynamic = "force-dynamic";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Campaign = {
  id: number;
  placement: "hero" | "promotional";
  title: string;
  subtitle?: string | null;
  description?: string | null;
  media_type: "video" | "image" | "animation";
  video_url?: string | null;
  poster_image?: string | null;
  mobile_video_url?: string | null;
  button_text?: string | null;
  button_url?: string | null;
};

type Product = {
  id: number;
  name: string;
  slug: string;
  sku: string;
  description?: string | null;
  category?: string | null;
  material?: string | null;
  price: string | number;
  compare_at_price?: string | number | null;
  stock: string | number;
  featured_image?: string | null;
  status: string;
  is_featured: string | number | boolean;
};

type Collection = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  product_count?: number;
};

type CollectionResponse = {
  status: string;
  data: Collection[];
  total?: number;
};

type ApiResponse<T> = {
  status: string;
  data: T[];
  total?: number;
};

type Category = {
  name: string;
  image: string;
};

const categoryImages: Record<string, string> = {
  rings: "photo-1605100804763-247f67b3557e",
  necklaces: "photo-1599643478518-a784e5dc4c8f",
  earrings: "photo-1535632066927-ab7c9ab60908",
  bracelets: "photo-1611591437281-460bfbe1220a",
  bangles: "photo-1617038220319-276d3cfab638",
  pendants: "photo-1611652022419-a9419f74343d",
};

const imageUrl = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`;

function mediaUrl(path?: string | null) {
  if (!path) return "";

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

async function getHomepageCampaigns(): Promise<Campaign[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/homepage/campaigns`,
      { cache: "no-store" }
    );

    if (!response.ok) return [];

    const result: ApiResponse<Campaign> = await response.json();

    return result.status === "success" && Array.isArray(result.data)
      ? result.data
      : [];
  } catch (error) {
    console.error("Campaign API error:", error);
    return [];
  }
}

async function getProducts(): Promise<Product[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/products`,
      { cache: "no-store" }
    );

    if (!response.ok) return [];

    const result: ApiResponse<Product> = await response.json();

    if (result.status !== "success" || !Array.isArray(result.data)) {
      return [];
    }

    return result.data.filter(
      (product) => product.status === "active"
    );
  } catch (error) {
    console.error("Product API error:", error);
    return [];
  }
}

async function getCollections(): Promise<Collection[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/collections`,
      { cache: "no-store" }
    );

    if (!response.ok) return [];

    const result: CollectionResponse = await response.json();

    return result.status === "success" && Array.isArray(result.data)
      ? result.data
      : [];
  } catch (error) {
    console.error("Collections API error:", error);
    return [];
  }
}

function formatPrice(price: string | number) {
  return `₹${Number(price).toLocaleString("en-IN")}`;
}

/* PRODUCT CARD */

function ProductCard({ product }: { product: Product }) {
  const productImage = mediaUrl(product.featured_image);
  const hasDiscount =
    Number(product.compare_at_price) > Number(product.price);

  return (
    <a
      href={`/products/${product.slug}`}
      className="group block min-w-0 text-[#29251f]"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-[#eee9df]">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-105"
          style={{
            backgroundImage: `url("${productImage || imageUrl(
              "photo-1605100804763-247f67b3557e"
            )}")`,
          }}
        />

        {hasDiscount && (
          <span className="absolute left-3 top-3 bg-[#17120e] px-3 py-1.5 text-[11px] font-medium tracking-wide text-white">
            SPECIAL PRICE
          </span>
        )}

        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-[#17120e]/85 py-3 text-center text-xs font-medium tracking-[0.14em] text-white transition-transform duration-300 group-hover:translate-y-0">
          VIEW PRODUCT
        </div>
      </div>

      <div className="pt-4">
        <h3 className="text-[15px] font-medium leading-snug text-[#29251f]">
          {product.name}
        </h3>

        <p className="mt-1.5 text-sm leading-relaxed text-[#81766a]">
          {product.material || product.category || "Fine Jewellery"}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold text-[#29251f]">
            {formatPrice(product.price)}
          </span>

          {hasDiscount && (
            <span className="text-[13px] text-[#998b79] line-through">
              {formatPrice(product.compare_at_price || 0)}
            </span>
          )}
        </div>
      </div>
    </a>
  );
}

/* PROMOTIONAL CAMPAIGNS */

function PromotionalCampaignSection({
  campaigns,
}: {
  campaigns: Campaign[];
}) {
  if (campaigns.length === 0) return null;

  return (
    <section
      aria-label="Promotional campaigns"
      className="flex w-full flex-col gap-0 bg-[#17120e]"
    >
      {campaigns.map((campaign) => {
        const media = mediaUrl(campaign.video_url);
        const poster = mediaUrl(campaign.poster_image);
        const mobileVideo = mediaUrl(campaign.mobile_video_url);

        return (
          <article
            key={campaign.id}
            className="relative min-h-[480px] h-[75svh] max-h-[850px] w-full overflow-hidden bg-[#211c17] sm:h-[80svh]"
          >
            {campaign.media_type === "video" && media ? (
              <video
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster={poster || undefined}
                className="absolute inset-0 h-full w-full object-cover"
              >
                {mobileVideo && (
                  <source
                    src={mobileVideo}
                    type="video/mp4"
                    media="(max-width: 768px)"
                  />
                )}
                <source src={media} type="video/mp4" />
              </video>
            ) : media || poster ? (
              <img
                src={media || poster}
                alt={campaign.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}

            <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-transparent" />

            <div className="relative z-10 mx-auto flex h-full max-w-[1500px] flex-col items-start justify-center px-6 py-16 text-white sm:px-10 lg:px-24">
              <span className="mb-5 text-[11px] font-semibold tracking-[0.2em] text-[#e7d1a9] sm:text-xs">
                ELARVYN EXCLUSIVE
              </span>

              <h2 className="mb-5 max-w-[750px] font-serif text-[clamp(34px,5vw,68px)] font-normal leading-[1.15]">
                {campaign.title}
              </h2>

              {campaign.subtitle && (
                <p className="mb-3 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
                  {campaign.subtitle}
                </p>
              )}

              {campaign.description && (
                <p className="max-w-[550px] text-sm leading-7 text-white/80 sm:text-[15px]">
                  {campaign.description}
                </p>
              )}

              {campaign.button_text && campaign.button_url && (
                <a
                  href={campaign.button_url}
                  className="mt-7 inline-flex min-h-12 items-center justify-center border border-[#e7d1a9] px-7 py-3 text-xs font-semibold tracking-[0.15em] text-white transition-all duration-300 hover:bg-[#e7d1a9] hover:text-[#17120e]"
                >
                  {campaign.button_text} →
                </a>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}

/* SECTION HEADING */

function SectionHeading({
  eyebrow,
  title,
  description,
  light = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  light?: boolean;
}) {
  return (
    <div className="mx-auto mb-9 max-w-3xl px-2 text-center sm:mb-12">
      <span className="mb-3 block text-[11px] font-semibold tracking-[0.2em] text-[#a17d43]">
        {eyebrow}
      </span>

      <h2
        className={`font-serif text-[clamp(29px,3.4vw,40px)] font-normal leading-tight ${
          light ? "text-[#f6f1e9]" : "text-[#29251f]"
        }`}
      >
        {title}
      </h2>

      {description && (
        <p
          className={`mt-3 text-sm leading-7 sm:text-[15px] ${
            light ? "text-[#c9bca9]" : "text-[#81766a]"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}

/* GENDER COLLECTION */

function GenderCollectionCard({
  title,
  eyebrow,
  image,
}: {
  title: string;
  eyebrow: string;
  image: string;
}) {
  return (
    <a
      href="/products"
      className="group relative flex min-h-[380px] aspect-[4/5] items-end justify-center overflow-hidden bg-[#241b14] p-6 text-center text-white sm:p-9"
      style={{
        backgroundImage: `linear-gradient(0deg, rgba(0,0,0,.78), rgba(0,0,0,.04) 75%), url("${imageUrl(
          image
        )}")`,
        backgroundPosition: "center",
        backgroundSize: "cover",
      }}
    >
      <div className="relative z-10 pb-3 transition-transform duration-500 group-hover:-translate-y-2">
        <span className="text-[11px] font-semibold tracking-[0.18em] text-[#e7d1a9]">
          {eyebrow}
        </span>

        <h3 className="my-3 font-serif text-[clamp(32px,4vw,42px)] font-normal">
          {title}
        </h3>

        <span className="inline-block border-b border-[#e7d1a9] pb-2 text-xs font-medium tracking-[0.16em]">
          EXPLORE COLLECTION →
        </span>
      </div>
    </a>
  );
}

/* HOMEPAGE */

export default async function Home() {
  const [campaigns, allProducts, collections] = await Promise.all([
    getHomepageCampaigns(),
    getProducts(),
    getCollections(),
  ]);

  const heroCampaigns = campaigns.filter(
    (campaign) => campaign.placement === "hero"
  );

  const promotionalCampaigns = campaigns.filter(
    (campaign) => campaign.placement === "promotional"
  );

  const newArrivals = [...allProducts]
    .sort((a, b) => b.id - a.id)
    .slice(0, 4);

  const featuredProducts = allProducts
    .filter(
      (product) =>
        product.is_featured === true ||
        Number(product.is_featured) === 1
    )
    .slice(0, 4);

  const bestSellers =
    featuredProducts.length > 0
      ? featuredProducts
      : [...allProducts].slice(0, 4);

  const categories: Category[] = Array.from(
    new Map(
      allProducts
        .filter((product) => product.category?.trim())
        .map((product) => {
          const name = product.category!.trim();

          return [
            name.toLowerCase(),
            {
              name: name.toUpperCase(),
              image:
                categoryImages[name.toLowerCase()] ||
                "photo-1605100804763-247f67b3557e",
            },
          ];
        })
    ).values()
  );

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f6f1e9] font-sans text-[#17120e]">
      <Header />

      {/* HERO CAMPAIGNS */}
      <CampaignSlider campaigns={heroCampaigns} />

      {/* PROMOTIONAL CAMPAIGNS */}
      <PromotionalCampaignSection campaigns={promotionalCampaigns} />

      {/* FOR HIM / FOR HER */}
      <section className="bg-[#f7f3ec] px-4 py-14 sm:px-8 sm:py-20 lg:px-[5.5%] lg:py-24">
        <SectionHeading
          eyebrow="DISCOVER YOUR STYLE"
          title="Jewellery for Every Story"
          description="Explore timeless expressions of elegance."
        />

        <div className="mx-auto grid max-w-[1500px] grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-7">
          <GenderCollectionCard
            title="For Him"
            eyebrow="THE MODERN GENTLEMAN"
            image="photo-1617038220319-276d3cfab638"
          />

          <GenderCollectionCard
            title="For Her"
            eyebrow="ELEGANCE REDEFINED"
            image="photo-1599643478518-a784e5dc4c8f"
          />
        </div>
      </section>

      {/* SHOP BY CATEGORY */}
      <section
        className="bg-[#f6f1e9] px-4 py-14 sm:px-8 sm:py-20 lg:px-[5.5%] lg:py-24"
        id="categories"
      >
        <SectionHeading
          eyebrow="EXPLORE OUR WORLD"
          title="Shop by Category"
          description="Discover pieces that become a part of your story."
        />

        {categories.length > 0 ? (
          <div className="mx-auto grid max-w-[1500px] grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-6 lg:grid-cols-6">
            {categories.map((category) => (
              <a
                href={`/products?category=${encodeURIComponent(category.name)}`}
                className="group block text-center"
                key={category.name}
              >
                <div className="aspect-[4/5] overflow-hidden bg-[#eee9df]">
                  <div
                    className="h-full w-full bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                    style={{
                      backgroundImage: `url("${imageUrl(category.image)}")`,
                    }}
                  />
                </div>

                <h3 className="mt-4 text-[13px] font-semibold tracking-[0.12em] text-[#29251f] transition-colors group-hover:text-[#a17d43] sm:text-sm">
                  {category.name}
                </h3>
              </a>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-[#81766a]">
            Jewellery categories will appear here soon.
          </p>
        )}
      </section>

      {/* NEW ARRIVALS */}
      <section
        className="bg-[#eee7dc] px-4 py-14 sm:px-8 sm:py-20 lg:px-[5.5%] lg:py-24"
        id="new-arrivals"
      >
        <SectionHeading
          eyebrow="JUST ARRIVED"
          title="New Arrivals"
          description="New expressions of timeless elegance."
        />

        {newArrivals.length > 0 ? (
          <div className="mx-auto grid max-w-[1500px] grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 lg:grid-cols-4 lg:gap-7">
            {newArrivals.map((product) => (
              <ProductCard product={product} key={product.id} />
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-[#81766a]">
            New arrivals coming soon.
          </p>
        )}

        <div className="mt-10 text-center sm:mt-12">
          <a
            href="/products"
            className="inline-flex min-h-12 items-center justify-center border border-[#29251f] bg-[#211912] px-7 py-3 text-xs font-semibold tracking-[0.14em] text-[#f6f1e9] transition-all duration-300 hover:border-[#c9a875] hover:bg-[#c9a875] hover:text-[#17120e]"
          >
            VIEW ALL JEWELLERY →
          </a>
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="bg-[#f6f1e9] px-4 py-14 sm:px-8 sm:py-20 lg:px-[5.5%] lg:py-24">
        <SectionHeading
          eyebrow="THE MOST LOVED"
          title="Our Best Sellers"
          description="Exceptional creations, cherished forever."
        />

        {bestSellers.length > 0 ? (
          <div className="mx-auto grid max-w-[1500px] grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 lg:grid-cols-4 lg:gap-7">
            {bestSellers.map((product) => (
              <ProductCard product={product} key={product.id} />
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-[#81766a]">
            Our best sellers will appear here soon.
          </p>
        )}

        <div className="mt-10 text-center">
          <a
            href="/products"
            className="inline-flex min-h-12 items-center justify-center border border-[#29251f] px-7 py-3 text-xs font-semibold tracking-[0.14em] text-[#29251f] transition-colors duration-300 hover:bg-[#29251f] hover:text-white"
          >
            EXPLORE ALL PRODUCTS →
          </a>
        </div>
      </section>

      {/* SIGNATURE COLLECTIONS */}
      <section
        id="collections"
        className="bg-[#17120e] px-4 py-16 text-[#f6f1e9] sm:px-8 sm:py-20 lg:px-[5.5%] lg:py-24"
      >
        <SectionHeading
          eyebrow="CURATED WITH DISTINCTION"
          title="Signature Collections"
          description="Discover the world of ELARVYN."
          light
        />

        {collections.length > 0 ? (
          <div
            className={`mx-auto grid w-full max-w-[1500px] gap-5 lg:gap-7 ${
              collections.length === 1
                ? "grid-cols-1"
                : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
            }`}
          >
            {collections.map((collection) => {
              const collectionImage = mediaUrl(collection.image);

              return (
                <a
                  href={`/collections/${collection.slug}`}
                  key={collection.id}
                  className={`group relative flex w-full items-end overflow-hidden bg-[#241b14] bg-cover bg-center text-white shadow-xl transition-transform duration-500 hover:-translate-y-1 ${
                    collections.length === 1
                      ? "h-[clamp(400px,62svh,560px)]"
                      : "h-[clamp(370px,54svh,480px)]"
                  }`}
                  style={{
                    backgroundImage: `
                      linear-gradient(
                        0deg,
                        rgba(0,0,0,.82) 0%,
                        rgba(0,0,0,.25) 48%,
                        rgba(0,0,0,.05) 100%
                      ),
                      url("${
                        collectionImage ||
                        imageUrl("photo-1617038220319-276d3cfab638")
                      }")
                    `,
                  }}
                >
                  <div className="relative z-10 w-full p-6 sm:p-8 lg:p-10">
                    <span className="mb-3 block text-[11px] font-semibold tracking-[0.16em] text-[#e7d1a9]">
                      ELARVYN SIGNATURE COLLECTION
                    </span>

                    <h3 className="mb-3 font-serif text-3xl font-normal leading-tight sm:text-4xl">
                      {collection.name}
                    </h3>

                    <p className="mb-6 max-w-xl text-sm leading-6 text-white/85">
                      {collection.description ||
                        "ELARVYN SIGNATURE CREATIONS"}
                    </p>

                    <span className="inline-block border-b border-[#c9a875] pb-2 text-xs font-semibold tracking-[0.14em] text-[#e7d1a9] transition-colors duration-300 group-hover:border-white group-hover:text-white">
                      EXPLORE COLLECTION →
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-[#c9bca9]">
            Our signature collections are coming soon.
          </p>
        )}
      </section>

      {/* BRAND STORY */}
      <section
        className="bg-[#f6f1e9] px-5 py-20 text-center sm:px-10 sm:py-24 lg:px-[18%] lg:py-28"
        id="story"
      >
        <span className="mb-5 block text-[11px] font-semibold tracking-[0.2em] text-[#a17d43]">
          THE HOUSE OF ELARVYN
        </span>

        <h2 className="font-serif text-[clamp(32px,4.5vw,50px)] font-normal leading-[1.2] text-[#29251f]">
          Beauty fades.
          <br />
          True elegance is eternal.
        </h2>

        <p className="mx-auto mt-7 max-w-2xl text-sm leading-8 text-[#766a5e] sm:text-[15px]">
          At ELARVYN, every creation is an expression of individuality,
          craftsmanship and timeless beauty. Jewellery is more than
          an ornament. It is a story, a memory and an heirloom.
        </p>

        <a
          href="/about"
          className="mt-9 inline-flex min-h-12 items-center justify-center border border-[#29251f] bg-[#211912] px-7 py-3 text-xs font-semibold tracking-[0.14em] text-[#f6f1e9] transition-all duration-300 hover:border-[#c9a875] hover:bg-[#c9a875] hover:text-[#17120e]"
        >
          DISCOVER OUR STORY →
        </a>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#120e0b] px-5 pb-7 pt-14 text-[#e8dfd2] sm:px-8 sm:pt-16 lg:px-[5.5%]">
        <div className="mx-auto grid max-w-[1500px] grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:gap-10">
          <div className="col-span-2 lg:col-span-1">
            <a href="/" className="inline-block">
              <span className="block font-serif text-3xl tracking-[0.2em] text-[#e7d1a9]">
                ELARVYN
              </span>
              <span className="mt-2 block text-center text-[10px] tracking-[0.23em] text-[#c9a875]">
                FINE JEWELLERY HOUSE
              </span>
            </a>

            <p className="mt-6 text-xs leading-7 tracking-[0.1em] text-[#b7a99a]">
              TIMELESS BY DESIGN.
              <br />
              ETERNAL BY NATURE.
            </p>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-semibold tracking-[0.16em] text-[#e7d1a9]">
              EXPLORE
            </h4>
            <div className="space-y-3">
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="/products">
                All Jewellery
              </a>
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="#collections">
                Collections
              </a>
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="#new-arrivals">
                New Arrivals
              </a>
            </div>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-semibold tracking-[0.16em] text-[#e7d1a9]">
              CLIENT CARE
            </h4>
            <div className="space-y-3">
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="/contact">
                Contact Us
              </a>
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="/shipping">
                Shipping & Returns
              </a>
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="/care">
                Jewellery Care
              </a>
            </div>
          </div>

          <div>
            <h4 className="mb-5 text-xs font-semibold tracking-[0.16em] text-[#e7d1a9]">
              THE HOUSE
            </h4>
            <div className="space-y-3">
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="/about">
                Our Story
              </a>
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="/privacy">
                Privacy Policy
              </a>
              <a className="block text-sm text-[#b7a99a] transition hover:text-white" href="/terms">
                Terms & Conditions
              </a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-[1500px] flex-col gap-3 border-t border-white/15 pt-6 text-[11px] tracking-wide text-[#988a7b] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 ELARVYN FINE JEWELLERY HOUSE</span>
          <span>TIMELESS BY DESIGN. ETERNAL BY NATURE.</span>
        </div>
      </footer>
    </main>
  );
}

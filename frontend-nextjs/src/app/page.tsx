import Header from "@/components/Header";
import CampaignSlider from "@/components/CampaignSlider";

export const dynamic = "force-dynamic";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Campaign = {
  id: number;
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
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=85`;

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

function formatPrice(price: string | number) {
  return `₹${Number(price).toLocaleString("en-IN")}`;
}

function ProductCard({ product }: { product: Product }) {
  const productImage = mediaUrl(product.featured_image);

  return (
    <a
      href={`/products/${product.slug}`}
      className="product-card"
      key={product.id}
    >
      <div
        className="product-image"
        style={{
          backgroundImage: productImage
            ? `url("${productImage}")`
            : `url("${imageUrl("photo-1605100804763-247f67b3557e")}")`,
        }}
      />

      <div className="product-info">
        <h3>{product.name}</h3>

        <p>{product.material || product.category || "Fine Jewellery"}</p>

        <div className="product-price">
          {formatPrice(product.price)}
        </div>

        {Number(product.compare_at_price) > Number(product.price) && (
          <span
            style={{
              color: "#998b79",
              fontSize: "12px",
              textDecoration: "line-through",
              marginLeft: "8px",
            }}
          >
            {formatPrice(product.compare_at_price || 0)}
          </span>
        )}
      </div>
    </a>
  );
}

export default async function Home() {
  const [campaigns, allProducts] = await Promise.all([
    getHomepageCampaigns(),
    getProducts(),
  ]);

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
    <main>
      <Header />

      {/* DYNAMIC HERO AND PROMOTIONAL CAMPAIGNS */}
      <CampaignSlider campaigns={campaigns} />

      {/* FOR HIM AND FOR HER */}
      <section
        style={{
          padding: "clamp(40px, 6vw, 85px) clamp(16px, 5vw, 75px)",
          background: "#f7f3ec",
        }}
      >
        <div className="section-heading">
          <span>DISCOVER YOUR STYLE</span>
          <h2>Jewellery for Every Story</h2>
          <p>Explore timeless expressions of elegance.</p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: "24px",
            maxWidth: "1500px",
            margin: "0 auto",
          }}
        >
          <a
            href="/products"
            style={{
              minHeight: "380px",
              aspectRatio: "4 / 5",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              padding: "35px 15px",
              color: "#fff",
              textAlign: "center",
              textDecoration: "none",
              backgroundImage: `linear-gradient(transparent, rgba(0,0,0,.75)), url(${imageUrl("photo-1617038220319-276d3cfab638")})`,
              backgroundPosition: "center",
              backgroundSize: "cover",
            }}
          >
            <div>
              <span>THE MODERN GENTLEMAN</span>
              <h2 style={{ fontFamily: "Georgia, serif", fontSize: "42px" }}>
                For Him
              </h2>
              EXPLORE COLLECTION →
            </div>
          </a>

          <a
            href="/products"
            style={{
              minHeight: "380px",
              aspectRatio: "4 / 5",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              padding: "35px 15px",
              color: "#fff",
              textAlign: "center",
              textDecoration: "none",
              backgroundImage: `linear-gradient(transparent, rgba(0,0,0,.75)), url(${imageUrl("photo-1599643478518-a784e5dc4c8f")})`,
              backgroundPosition: "center",
              backgroundSize: "cover",
            }}
          >
            <div>
              <span>ELEGANCE REDEFINED</span>
              <h2 style={{ fontFamily: "Georgia, serif", fontSize: "42px" }}>
                For Her
              </h2>
              EXPLORE COLLECTION →
            </div>
          </a>
        </div>
      </section>

      {/* DYNAMIC SHOP BY CATEGORY */}
      <section className="section" id="categories">
        <div className="section-heading">
          <span>EXPLORE OUR WORLD</span>
          <h2>Shop by Category</h2>
          <p>Discover pieces that become a part of your story.</p>
        </div>

        <div className="category-grid">
          {categories.map((category) => (
            <a
              href={`/products?category=${encodeURIComponent(category.name)}`}
              className="category-card"
              key={category.name}
            >
              <div
                className="category-image"
                style={{
                  backgroundImage: `url(${imageUrl(category.image)})`,
                }}
              />
              <h3>{category.name}</h3>
            </a>
          ))}
        </div>

        {categories.length === 0 && (
          <p style={{ textAlign: "center", color: "#81766a" }}>
            Jewellery categories will appear here soon.
          </p>
        )}
      </section>

      {/* DYNAMIC NEW ARRIVALS */}
      <section className="section products-section" id="new-arrivals">
        <div className="section-heading">
          <span>JUST ARRIVED</span>
          <h2>New Arrivals</h2>
          <p>New expressions of timeless elegance.</p>
        </div>

        <div className="product-grid">
          {newArrivals.map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
        </div>

        {newArrivals.length === 0 && (
          <p style={{ textAlign: "center" }}>
            New arrivals coming soon.
          </p>
        )}

        <div style={{ textAlign: "center", marginTop: "35px" }}>
          <a href="/products" className="outline-button">
            VIEW ALL JEWELLERY →
          </a>
        </div>
      </section>

      {/* DYNAMIC FEATURED PRODUCTS */}
      <section className="section">
        <div className="section-heading">
          <span>THE MOST LOVED</span>
          <h2>Our Best Sellers</h2>
          <p>Exceptional creations, cherished forever.</p>
        </div>

        <div className="product-grid">
          {bestSellers.map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
        </div>
      </section>

      {/* SIGNATURE COLLECTIONS */}
      <section className="section collections-section" id="collections">
        <div className="section-heading">
          <span>CURATED WITH DISTINCTION</span>
          <h2>Signature Collections</h2>
          <p>Discover the world of ELARVYN.</p>
        </div>

        <div className="collection-grid">
          <a
            href="/products"
            className="collection-card"
            style={{
              backgroundImage: `url(${imageUrl("photo-1617038220319-276d3cfab638")})`,
            }}
          >
            <div>
              <h3>Éclat</h3>
              <p>THE BRILLIANCE OF DIAMONDS</p>
              Explore Collection →
            </div>
          </a>

          <a
            href="/products"
            className="collection-card"
            style={{
              backgroundImage: `url(${imageUrl("photo-1599643478518-a784e5dc4c8f")})`,
            }}
          >
            <div>
              <h3>Éternelle</h3>
              <p>TIMELESS GOLD CREATIONS</p>
              Explore Collection →
            </div>
          </a>

          <a
            href="/products"
            className="collection-card"
            style={{
              backgroundImage: `url(${imageUrl("photo-1535632066927-ab7c9ab60908")})`,
            }}
          >
            <div>
              <h3>Essence</h3>
              <p>BEAUTY IN EVERY DETAIL</p>
              Explore Collection →
            </div>
          </a>
        </div>
      </section>

      {/* BRAND STORY */}
      <section className="story-section" id="story">
        <span className="eyebrow">THE HOUSE OF ELARVYN</span>

        <h2>
          Beauty fades.
          <br />
          True elegance is eternal.
        </h2>

        <p>
          At ELARVYN, every creation is an expression of individuality,
          craftsmanship and timeless beauty. Jewellery is more than
          an ornament. It is a story, a memory and an heirloom.
        </p>

        <a href="/about" className="outline-button">
          Discover Our Story →
        </a>
      </section>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="footer-top">
          <div>
            <a href="/" className="brand">
              ELARVYN
              <small>FINE JEWELLERY HOUSE</small>
            </a>
            <p>TIMELESS BY DESIGN. ETERNAL BY NATURE.</p>
          </div>

          <div>
            <h4>EXPLORE</h4>
            <a href="/products">All Jewellery</a>
            <a href="#collections">Collections</a>
            <a href="#new-arrivals">New Arrivals</a>
          </div>

          <div>
            <h4>CLIENT CARE</h4>
            <a href="/contact">Contact Us</a>
            <a href="/shipping">Shipping & Returns</a>
            <a href="/care">Jewellery Care</a>
          </div>

          <div>
            <h4>THE HOUSE</h4>
            <a href="/about">Our Story</a>
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms & Conditions</a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 ELARVYN FINE JEWELLERY HOUSE</span>
          <span>TIMELESS BY DESIGN. ETERNAL BY NATURE.</span>
        </div>
      </footer>
    </main>
  );
}

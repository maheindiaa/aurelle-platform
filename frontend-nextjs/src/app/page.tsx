
import Header from "@/components/Header";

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

type CampaignResponse = {
  status: string;
  data: Campaign[];
};

async function getHomepageCampaigns(): Promise<Campaign[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/homepage/campaigns`,
      { cache: "no-store" }
    );

    if (!response.ok) return [];

    const result: CampaignResponse = await response.json();

    return result.status === "success" && Array.isArray(result.data)
      ? result.data
      : [];
  } catch (error) {
    console.error("Homepage campaign API error:", error);
    return [];
  }
}

function mediaUrl(path?: string | null) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

const categories = [
  { name: "RINGS", image: "photo-1605100804763-247f67b3557e" },
  { name: "NECKLACES", image: "photo-1599643478518-a784e5dc4c8f" },
  { name: "EARRINGS", image: "photo-1535632066927-ab7c9ab60908" },
  { name: "BRACELETS", image: "photo-1611591437281-460bfbe1220a" },
  { name: "BANGLES", image: "photo-1617038220319-276d3cfab638" },
  { name: "PENDANTS", image: "photo-1611652022419-a9419f74343d" },
];

const products = [
  {
    name: "The Eternal Diamond Ring",
    price: "₹24,999",
    image: "photo-1605100804763-247f67b3557e",
  },
  {
    name: "Celeste Gold Necklace",
    price: "₹54,999",
    image: "photo-1599643478518-a784e5dc4c8f",
  },
  {
    name: "Étoile Diamond Earrings",
    price: "₹18,999",
    image: "photo-1535632066927-ab7c9ab60908",
  },
  {
    name: "Lumière Gold Bracelet",
    price: "₹32,999",
    image: "photo-1611591437281-460bfbe1220a",
  },
];

const imageUrl = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=85`;

function CampaignMedia({ campaign }: { campaign: Campaign }) {
  const src = mediaUrl(campaign.video_url);
  const poster = mediaUrl(campaign.poster_image);

  if (!src) return null;

  if (campaign.media_type === "video") {
    return (
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={poster || undefined}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      >
        {campaign.mobile_video_url && (
          <source
            src={mediaUrl(campaign.mobile_video_url)}
            type="video/mp4"
            media="(max-width: 768px)"
          />
        )}
        <source src={src} type="video/mp4" />
      </video>
    );
  }

  return (
    <img
      src={src}
      alt={campaign.title}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
      }}
    />
  );
}

export default async function Home() {
  const campaigns = await getHomepageCampaigns();
  const heroCampaign = campaigns[0] ?? null;
  const promotionalCampaigns = campaigns.slice(1);

  return (
    <main>
      <Header />

      {/* DYNAMIC HERO OR EXISTING FALLBACK HERO */}
      <section className="hero">
        {heroCampaign ? (
          <>
            <div
              className="hero-video"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
              }}
            >
              <CampaignMedia campaign={heroCampaign} />
            </div>

            <div className="hero-overlay" />

            <div className="hero-content">
              <span className="eyebrow">
                THE ART OF FINE JEWELLERY
              </span>

              <h1>{heroCampaign.title}</h1>

              {heroCampaign.subtitle && <p>{heroCampaign.subtitle}</p>}

              {heroCampaign.description && (
                <p>{heroCampaign.description}</p>
              )}

              {heroCampaign.button_text && heroCampaign.button_url && (
                <a
                  href={heroCampaign.button_url}
                  className="outline-button"
                >
                  {heroCampaign.button_text} →
                </a>
              )}
            </div>

            <div className="hero-caption">
              ELARVYN — A CELEBRATION OF ETERNAL BEAUTY
            </div>
          </>
        ) : (
          <>
            <video
              className="hero-video"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster="/images/hero-poster.jpg"
            >
              <source src="/videos/elarvyn-hero.mp4" type="video/mp4" />
            </video>

            <div className="hero-overlay" />

            <div className="hero-content">
              <span className="eyebrow">
                THE ART OF FINE JEWELLERY
              </span>
              <h1>
                Timeless by Design.
                <br />
                Eternal by Nature.
              </h1>
              <p>Gold &nbsp; | &nbsp; Diamonds &nbsp; | &nbsp; Precious Stones</p>
              <a href="/products" className="outline-button">
                Discover the Collection &nbsp; →
              </a>
            </div>

            <div className="hero-caption">
              ELARVYN — A CELEBRATION OF ETERNAL BEAUTY
            </div>
          </>
        )}
      </section>

      {/* ADDITIONAL ADMIN CAMPAIGNS */}
      {promotionalCampaigns.length > 0 && (
        <section className="section">
          {promotionalCampaigns.map((campaign) => (
            <div
              key={campaign.id}
              style={{
                position: "relative",
                width: "100%",
                minHeight: "360px",
                height: "min(55vw, 620px)",
                overflow: "hidden",
                marginBottom: "35px",
                background: "#211b17",
              }}
            >
              <CampaignMedia campaign={campaign} />

              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(90deg, rgba(0,0,0,.65), rgba(0,0,0,.05))",
                  pointerEvents: "none",
                }}
              />

              <div
                style={{
                  position: "absolute",
                  left: "7%",
                  bottom: "12%",
                  maxWidth: "550px",
                  color: "#fff",
                }}
              >
                <h2 style={{ fontSize: "clamp(28px, 5vw, 54px)" }}>
                  {campaign.title}
                </h2>

                {campaign.subtitle && <p>{campaign.subtitle}</p>}

                {campaign.description && <p>{campaign.description}</p>}

                {campaign.button_text && campaign.button_url && (
                  <a
                    href={campaign.button_url}
                    className="outline-button"
                  >
                    {campaign.button_text} →
                  </a>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* SHOP BY CATEGORY */}
      <section className="section" id="categories">
        <div className="section-heading">
          <span>EXPLORE OUR WORLD</span>
          <h2>Shop by Category</h2>
          <p>Discover pieces that become a part of your story.</p>
        </div>

        <div className="category-grid">
          {categories.map((category) => (
            <a href="/products" className="category-card" key={category.name}>
              <div
                className="category-image"
                style={{ backgroundImage: `url(${imageUrl(category.image)})` }}
              />
              <h3>{category.name}</h3>
            </a>
          ))}
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="section products-section" id="new-arrivals">
        <div className="section-heading">
          <span>JUST ARRIVED</span>
          <h2>New Arrivals</h2>
          <p>New expressions of timeless elegance.</p>
        </div>

        <div className="product-grid">
          {products.map((product) => (
            <a href="/products" key={product.name}>
              <div
                className="product-image"
                style={{ backgroundImage: `url(${imageUrl(product.image)})` }}
              />
              <div className="product-info">
                <h3>{product.name}</h3>
                <p>Fine Jewellery Collection</p>
                <div className="product-price">{product.price}</div>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="section">
        <div className="section-heading">
          <span>THE MOST LOVED</span>
          <h2>Our Best Sellers</h2>
          <p>Exceptional creations, cherished forever.</p>
        </div>

        <div className="product-grid">
          {products.slice().reverse().map((product) => (
            <a href="/products" key={product.name}>
              <div
                className="product-image"
                style={{ backgroundImage: `url(${imageUrl(product.image)})` }}
              />
              <div className="product-info">
                <h3>{product.name}</h3>
                <p>ELARVYN Signature</p>
                <div className="product-price">{product.price}</div>
              </div>
            </a>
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

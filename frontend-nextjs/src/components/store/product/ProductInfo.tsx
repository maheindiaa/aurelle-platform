"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/types/store/product";
import { cartApi } from "@/lib/store/cart-api";

type Props = {
  product: Product;
};

const WISHLIST_KEY = "elarvyn_wishlist";

export default function ProductInfo({ product }: Props) {
  const router = useRouter();

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [adding, setAdding] = useState(false);
  const [buying, setBuying] = useState(false);

  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");

  const [wishlist, setWishlist] = useState(false);
  const [pincode, setPincode] = useState("");
  const [deliveryMessage, setDeliveryMessage] = useState("");

  const [openDetails, setOpenDetails] = useState<string | null>(null);

  const price = Number(product.price);
  const mrp = Number(product.compare_at_price || 0);
  const stock = Number(product.stock);

  const inStock = stock > 0;


  // Jewellery specifications from the product detail API
  const jewellerySpecs = product.specifications;

  const netWeight = jewellerySpecs?.net_weight
    ? `${jewellerySpecs.net_weight} g`
    : "Not specified";

  const grossWeight = jewellerySpecs?.gross_weight
    ? `${jewellerySpecs.gross_weight} g`
    : "Not specified";

  const diamondWeight = jewellerySpecs?.stone_weight_carat
    ? `${jewellerySpecs.stone_weight_carat} ct`
    : "Not specified";

  // Ring sizes from product variants
  const availableSizes = (product.variants ?? [])
    .flatMap((variant) =>
      String(variant.size ?? "").split(",")
    )
    .map((size) => size.trim())
    .filter(Boolean);

  const uniqueSizes = [...new Set(availableSizes)];

  useEffect(() => {
    if (uniqueSizes.length > 0 && !uniqueSizes.includes(selectedSize)) {
      setSelectedSize(uniqueSizes[0]);
    }
  }, [product.id, uniqueSizes.join(","), selectedSize]);

  useEffect(() => {
    if (uniqueSizes.length > 0 && !uniqueSizes.includes(selectedSize)) {
      setSelectedSize(uniqueSizes[0]);
    }
  }, [product.id, uniqueSizes.join("|"), selectedSize]);


  const discount =
    mrp > price
      ? Math.round(((mrp - price) / mrp) * 100)
      : 0;

  const formatPrice = (value: number) =>
    `₹${value.toLocaleString("en-IN")}`;

  // Load wishlist status from browser storage
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(WISHLIST_KEY) || "[]"
      );

      setWishlist(
        Array.isArray(saved) &&
          saved.some(
            (item: { id: number | string }) =>
              String(item.id) === String(product.id)
          )
      );
    } catch {
      setWishlist(false);
    }
  }, [product.id]);

  const toggleWishlist = () => {
    try {
      const wishlistKey = "elarvyn_wishlist";

      const savedWishlist = JSON.parse(
        localStorage.getItem(wishlistKey) || "[]"
      );

      const productId = String(product.id);
      const productSlug = product.slug;

      const alreadyExists = savedWishlist.some(
        (item: any) =>
          String(item.id) === productId ||
          item.slug === productSlug
      );

      let updatedWishlist;

      if (alreadyExists) {
        // REMOVE from wishlist
        updatedWishlist = savedWishlist.filter(
          (item: any) =>
            String(item.id) !== productId &&
            item.slug !== productSlug
        );
      } else {
        // ADD to wishlist
        updatedWishlist = [
          ...savedWishlist,
          {
            id: product.id,
            name: product.name,
            slug: product.slug,
            price: product.price,
            featured_image: product.featured_image,
          },
        ];
      }

      localStorage.setItem(
        wishlistKey,
        JSON.stringify(updatedWishlist)
      );

      window.dispatchEvent(
        new Event("elarvyn-wishlist-updated")
      );

      setWishlist(!alreadyExists);
    } catch (error) {
      console.error("Wishlist update failed:", error);
    }
  };

  async function addProductToCart() {
    if (!inStock || adding || buying) return false;

    setAdding(true);
    setCartMessage("");
    setCartError("");

    try {
      await cartApi.add(Number(product.id), quantity);

      setCartMessage(
        `${product.name} has been added to your bag.`
      );

      return true;
    } catch (error) {
      setCartError(
        error instanceof Error
          ? error.message
          : "Unable to add product to cart."
      );

      return false;
    } finally {
      setAdding(false);
    }
  }

  async function handleAddToCart() {
    await addProductToCart();
  }

  async function handleBuyNow() {
    if (!inStock || adding || buying) return;

    setBuying(true);
    setCartMessage("");
    setCartError("");

    try {
      await cartApi.add(Number(product.id), quantity);

      router.push("/checkout");
    } catch (error) {
      setCartError(
        error instanceof Error
          ? error.message
          : "Unable to proceed. Please try again."
      );
    } finally {
      setBuying(false);
    }
  }

  function checkPincode() {
    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      setDeliveryMessage("Please enter a valid 6-digit pincode.");
      return;
    }

    setDeliveryMessage(
      "Pincode entered. Delivery availability will be confirmed during checkout."
    );
  }

  const productSpecifications = [
    ["Product Code", product.sku || "Not specified"],
    ["Material", product.material || "Not specified"],
    ["Category", product.category || "Fine Jewellery"],
    ["Gender", product.gender?.replaceAll("_", " ") || "Unspecified"],
  ];

  const jewellerySpecifications = [
    ["Metal Type", jewellerySpecs?.metal_type || "Not specified"],
    ["Gold Purity", product.variants?.[0]?.purity || "Not specified"],
    ["Gross Weight", grossWeight],
    ["Net Weight", netWeight],
    ["Diamond / Stone", jewellerySpecs?.stone_type || "Not specified"],
    ["Diamond Weight", diamondWeight],
    ["Diamond Cut", jewellerySpecs?.diamond_cut || "Not specified"],
    ["Diamond Clarity", jewellerySpecs?.diamond_clarity || "Not specified"],
    ["Diamond Color", jewellerySpecs?.diamond_color || "Not specified"],
    ["Dimensions", jewellerySpecs?.dimensions || "Not specified"],
    ["Certification", jewellerySpecs?.certification || "Not specified"],
    ["Care Instructions", jewellerySpecs?.care_instructions || "Not specified"],
  ];

  function toggleDetails(title: string) {
    setOpenDetails((current) =>
      current === title ? null : title
    );
  }

  return (
    <section className="product-info-panel flex flex-col text-[#211a14]">
      {/* Brand */}
      <p className="text-[12px] tracking-[0.2em] text-[#a17c43]">
        ELARVYN · FINE JEWELLERY HOUSE
      </p>

      <p className="mt-8 text-[13px] uppercase tracking-[0.25em] text-[#928477]">
        {product.category || "Fine Jewellery"}
      </p>

      <h1 className="mt-3 font-serif text-3xl font-normal leading-tight sm:text-4xl lg:text-[42px]">
        {product.name}
      </h1>

      {product.sku && (
        <p className="mt-4 text-[13px] tracking-wider text-[#928477]">
          PRODUCT CODE: {product.sku}
        </p>
      )}

      {/* Price */}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <span className="font-serif text-[30px] sm:text-[32px]">
          {formatPrice(price)}
        </span>

        {discount > 0 && (
          <>
            <span className="text-[14px] text-[#a69b8d] line-through">
              {formatPrice(mrp)}
            </span>

            <span className="border border-[#a17c43]/40 px-2 py-1 text-[13px] text-[#a17c43]">
              {discount}% OFF
            </span>
          </>
        )}
      </div>

      <p className="mt-2 text-[13px] text-[#928477]">
        Inclusive of applicable taxes
      </p>

      {/* Stock */}
      <p
        className={`mt-4 text-[14px] ${
          inStock ? "text-green-700" : "text-red-700"
        }`}
      >
        {inStock
          ? `${stock} pieces available`
          : "Currently unavailable"}
      </p>

      <div className="my-7 h-px bg-[#ded5c8]" />

      {/* Story */}
      <h2 className="text-[14px] tracking-[0.18em] text-[#a17c43]">
        THE STORY
      </h2>

      <p className="mt-3 text-[16px] leading-7 text-[#71675c] sm:text-[17px]">
        {product.description ||
          "A timeless expression of fine jewellery."}
      </p>

      {/* Compact jewellery highlights + selectable size */}
      <div className="mt-6 rounded-sm border border-[#c9a875] bg-[#fffaf1] p-5 shadow-sm sm:p-6">
        <div className="grid grid-cols-3 divide-x divide-[#d8c29a]">
          <div className="px-2 first:pl-0 sm:px-4">
            <span className="block text-[10px] font-semibold tracking-[0.13em] text-[#80602f] sm:text-[11px]">NET WEIGHT</span>
            <strong className="mt-2 block font-serif text-xl font-medium text-[#211a14] sm:text-2xl">{netWeight}</strong>
          </div>
          <div className="px-2 sm:px-4">
            <span className="block text-[10px] font-semibold tracking-[0.13em] text-[#80602f] sm:text-[11px]">GOLD PURITY</span>
            <strong className="mt-2 block font-serif text-xl font-medium text-[#211a14] sm:text-2xl">{product.variants?.[0]?.purity || "—"}</strong>
          </div>
          <div className="px-2 sm:px-4">
            <span className="block text-[10px] font-semibold tracking-[0.13em] text-[#80602f] sm:text-[11px]">DIAMOND</span>
            <strong className="mt-2 block font-serif text-xl font-medium text-[#211a14] sm:text-2xl">{diamondWeight}</strong>
          </div>
        </div>

        {uniqueSizes.length > 0 && (
          <div className="mt-5 border-t border-[#dfd1bb] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-[0.14em] text-[#80602f]">SELECT RING SIZE</span>
              <span className="text-xs text-[#5d4a33]">Selected: <strong>{selectedSize || uniqueSizes[0]}</strong></span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Select ring size">
              {uniqueSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={selectedSize === size}
                  onClick={() => setSelectedSize(size)}
                  className={`flex h-10 min-w-10 items-center justify-center border px-3 text-sm font-medium transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a17c43] ${
                    selectedSize === size
                      ? "border-[#211a14] bg-[#211a14] text-[#fffaf1] shadow-sm"
                      : "border-[#bda277] bg-white text-[#211a14] hover:border-[#211a14] hover:bg-[#f0e4d1]"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-5 text-[#6f6253]">Choose your preferred ring size before adding to bag.</p>
          </div>
        )}
      </div>

      {/* Quantity */}
      <div className="mt-7">
        <p className="mb-3 text-[13px] tracking-[0.15em] text-[#928477]">
          QUANTITY
        </p>

        <div className="flex h-12 w-32 items-center justify-between border border-[#d8cdbd]">
          <button
            type="button"
            disabled={quantity <= 1}
            onClick={() =>
              setQuantity((q) => Math.max(1, q - 1))
            }
            className="h-full flex-1 disabled:opacity-30"
            aria-label="Decrease quantity"
          >
            −
          </button>

          <span>{quantity}</span>

          <button
            type="button"
            disabled={quantity >= stock}
            onClick={() =>
              setQuantity((q) => Math.min(stock, q + 1))
            }
            className="h-full flex-1 disabled:opacity-30"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>

      {/* Wishlist and Add to Cart */}
      <div className="mt-8 flex gap-3">
        <button
          type="button"
          onClick={toggleWishlist}
          aria-label={
            wishlist ? "Remove from wishlist" : "Add to wishlist"
          }
          title={wishlist ? "Remove from Wishlist" : "Add to Wishlist"}
          className={`flex h-14 w-14 shrink-0 items-center justify-center border transition ${
            wishlist
              ? "border-[#a17c43] bg-[#a17c43]/10 text-[#a17c43]"
              : "border-[#d8cdbd] hover:border-[#a17c43]"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill={wishlist ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
          </svg>
        </button>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock || adding || buying}
          className="product-cta-button flex min-h-14 flex-1 items-center justify-center bg-[#211a14] px-5 text-[14px] tracking-[0.15em] text-[#f8f5ef] transition hover:bg-[#a17c43] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {adding
            ? "ADDING..."
            : inStock
              ? "ADD TO CART"
              : "OUT OF STOCK"}
        </button>
      </div>

      {/* Buy Now */}
      <button
        type="button"
        onClick={handleBuyNow}
        disabled={!inStock || adding || buying}
        className="product-buy-button mt-3 flex min-h-14 w-full items-center justify-center border border-[#211a14] px-6 text-[14px] tracking-[0.15em] transition hover:bg-[#211a14] hover:text-[#f8f5ef] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {buying ? "PROCESSING..." : "BUY NOW"}
      </button>

      {/* Cart feedback */}
      {cartMessage && (
        <div
          role="status"
          className="mt-4 border border-green-700/30 bg-green-50 p-4 text-[14px] text-green-800"
        >
          <p>{cartMessage}</p>

          <Link
            href="/cart"
            className="mt-3 inline-block text-[14px] font-medium underline underline-offset-4"
          >
            VIEW BAG
          </Link>
        </div>
      )}

      {cartError && (
        <p
          role="alert"
          className="mt-4 border border-red-700/30 bg-red-50 p-4 text-[14px] text-red-800"
        >
          {cartError}
        </p>
      )}

      {/* Delivery Pincode */}
      <div className="mt-8 border border-[#ded5c8] p-4">
        <p className="text-[13px] tracking-[0.15em] text-[#a17c43]">
          CHECK DELIVERY
        </p>

        <div className="mt-3 flex">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(event) => {
              setPincode(
                event.target.value.replace(/\D/g, "").slice(0, 6)
              );
              setDeliveryMessage("");
            }}
            placeholder="Enter 6-digit pincode"
            className="min-w-0 flex-1 border-b border-[#d8cdbd] bg-transparent px-2 py-3 text-[15px] outline-none focus:border-[#a17c43]"
          />

          <button
            type="button"
            onClick={checkPincode}
            className="px-4 text-[13px] tracking-wider text-[#a17c43] hover:text-[#211a14]"
          >
            CHECK
          </button>
        </div>

        {deliveryMessage && (
          <p className="mt-3 text-[13px] leading-6 text-[#82786d]">
            {deliveryMessage}
          </p>
        )}
      </div>

      {/* Brand Benefits */}
      <div className="mt-7 grid grid-cols-3 gap-3 border-y border-[#d8c29a] py-6 text-center">
        <div>
          <span className="mx-auto flex h-10 w-10 items-center justify-center text-[#a17c43] sm:h-11 sm:w-11" aria-hidden="true"><svg className="!block !h-8 !w-8 !max-h-8 !max-w-8" width="32" height="32" viewBox="0 0 24 24" fill="none"><path d="M12 3 19 6v5c0 4.5-3 7.5-7 10-4-2.5-7-5.5-7-10V6l7-3Z" stroke="currentColor" strokeWidth="1.6"/><path d="m8.5 12 2.2 2.2 4.8-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
          <p className="mt-3 text-[10px] font-medium tracking-[0.08em] text-[#5d4a33] sm:text-[11px]">
            CERTIFIED
          </p>
        </div>

        <div>
          <span className="mx-auto flex h-10 w-10 items-center justify-center text-[#a17c43] sm:h-11 sm:w-11" aria-hidden="true"><svg className="!block !h-8 !w-8 !max-h-8 !max-w-8" width="32" height="32" viewBox="0 0 24 24" fill="none"><path d="M12 3v18M5 7h14M6.5 7 4 12h5L6.5 7Zm11 0L15 12h5l-2.5-5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 17h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></span>
          <p className="mt-3 text-[10px] font-medium tracking-[0.08em] text-[#5d4a33] sm:text-[11px]">
            LIFETIME CARE
          </p>
        </div>

        <div>
          <span className="mx-auto flex h-10 w-10 items-center justify-center text-[#a17c43] sm:h-11 sm:w-11" aria-hidden="true"><svg className="!block !h-8 !w-8 !max-h-8 !max-w-8" width="32" height="32" viewBox="0 0 24 24" fill="none"><rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.6"/><path d="M3 10h18M7 14h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></span>
          <p className="mt-3 text-[10px] font-medium tracking-[0.08em] text-[#5d4a33] sm:text-[11px]">
            SECURE PAYMENT
          </p>
        </div>
      </div>

      {/* Product Details Accordion */}
      <div className="mt-8 border-t border-[#ded5c8]">
        {[
          {
            title: "Product Details",
            content: product.description ||
              "A timeless expression of fine jewellery.",
          },
          {
            title: "Product Information",
            content: productSpecifications
              .map(([label, value]) => `${label}: ${value}`)
              .join("\n"),
          },
          {
            title: "Gold & Diamond Specifications",
            content: jewellerySpecifications
              .map(([label, value]) => `${label}: ${value}`)
              .join("\n"),
          },
          {
            title: "Size & Fit",
            content: uniqueSizes.length
              ? `Available ring sizes: ${uniqueSizes.join(", ")}\\nSelected size: ${selectedSize || "Not selected"}`
              : "Size information is not available for this product.",
          },
          {
            title: "Price & Offers",
            content: discount > 0
              ? `Price: ${formatPrice(price)} | MRP: ${formatPrice(mrp)} | Discount: ${discount}%`
              : `Price: ${formatPrice(price)}`,
          },
          {
            title: "Shipping & Delivery",
            content:
              "Delivery availability and estimated delivery date will be confirmed during checkout.",
          },
          {
            title: "Returns & Exchange",
            content:
              "Please refer to ELARVYN's return and exchange policy before placing your order.",
          },
          {
            title: "Jewellery Care",
            content:
              "Store your jewellery in a dry, separate pouch. Avoid direct contact with perfume, chemicals and moisture.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="border-b border-[#ded5c8]"
          >
            <button
              type="button"
              onClick={() => toggleDetails(item.title)}
              className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-[#9a7135]"
              aria-expanded={openDetails === item.title}
            >
              <span className="text-[14px] tracking-[0.1em]">
                {item.title.toUpperCase()}
              </span>

              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#c9a875] text-base font-medium text-[#8b642f] transition-colors">
                {openDetails === item.title ? "−" : "+"}
              </span>
            </button>

            {openDetails === item.title && (
              <p className="whitespace-pre-line pb-5 text-[14px] leading-7 text-[#5d5145] sm:text-[15px]">
                {item.content}
              </p>
            )}
          </div>
        ))}
      </div>

      <p className="mt-6 text-[14px] leading-7 text-[#82786d]">
        Each ELARVYN creation is selected with care and crafted
        to celebrate timeless elegance.
      </p>

      {/* Mobile sticky purchase bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#ded5c8] bg-[#f8f5ef] p-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0">
            <p className="font-serif text-[20px]">
              {formatPrice(price)}
            </p>
            <p className="text-[12px] tracking-wider text-[#928477]">
              {product.name}
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!inStock || adding || buying}
            className="product-sticky-button ml-auto min-h-12 flex-1 bg-[#211a14] px-3 text-[13px] tracking-[0.08em] text-[#f8f5ef] disabled:opacity-50"
          >
            {adding ? "ADDING..." : "ADD TO BAG"}
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={!inStock || adding || buying}
            className="min-h-12 flex-1 border border-[#211a14] px-3 text-[13px] tracking-[0.08em] disabled:opacity-50"
          >
            {buying ? "..." : "BUY NOW"}
          </button>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AccountPageLayout from "@/app/account/AccountPageLayout";
import { cartApi } from "@/lib/store/cart-api";

type WishlistItem = {
  id: string | number;
  name: string;
  slug: string;
  price: string | number;
  featured_image?: string | null;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export default function WishlistPage() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [movingId, setMovingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  const loadWishlist = useCallback(() => {
    try {
      const savedWishlist = localStorage.getItem("elarvyn_wishlist");

      if (savedWishlist) {
        const parsed = JSON.parse(savedWishlist);
        setItems(Array.isArray(parsed) ? parsed : []);
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error("Wishlist loading failed:", error);
      setItems([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadWishlist();

    window.addEventListener(
      "elarvyn-wishlist-updated",
      loadWishlist
    );

    window.addEventListener("storage", loadWishlist);

    return () => {
      window.removeEventListener(
        "elarvyn-wishlist-updated",
        loadWishlist
      );

      window.removeEventListener("storage", loadWishlist);
    };
  }, [loadWishlist]);

  const removeFromWishlist = (id: string | number) => {
    const updatedWishlist = items.filter(
      (item) => String(item.id) !== String(id)
    );

    setItems(updatedWishlist);

    localStorage.setItem(
      "elarvyn_wishlist",
      JSON.stringify(updatedWishlist)
    );

    window.dispatchEvent(new Event("elarvyn-wishlist-updated"));
  };

  const moveToCart = async (item: WishlistItem) => {
    const itemId = String(item.id);

    if (movingId === itemId) return;

    setMovingId(itemId);
    setActionMessage("");

    try {
      await cartApi.add(Number(item.id), 1);

      // Cart mein successfully add hone ke baad hi wishlist se remove
      removeFromWishlist(item.id);

      setActionMessage(`${item.name} moved to your bag.`);
    } catch (error) {
      setActionMessage(
        error instanceof Error
          ? error.message
          : "Unable to move this product to your bag."
      );
    } finally {
      setMovingId(null);
    }
  };

  const formatPrice = (price: string | number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(price || 0));
  };

  return (
    <AccountPageLayout
      title="My Wishlist"
      subtitle="A collection of pieces you love, saved for another moment."
    >
      {!loaded ? (
        <div className="py-16 text-center text-sm text-[#70665b]">
          Loading your wishlist...
        </div>
      ) : items.length === 0 ? (
        <>
          <section className="border border-[#e5ded2] bg-white px-6 py-16 text-center shadow-sm sm:py-20">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#dfd2bd] font-serif text-4xl text-[#b18b57]">
              ♡
            </div>

            <p className="mt-7 text-[10px] uppercase tracking-[0.3em] text-[#a17d4b]">
              YOUR PERSONAL SELECTION
            </p>

            <h2 className="mt-3 font-serif text-3xl text-[#211b16]">
              Your wishlist is waiting
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#70665b]">
              Save the jewellery pieces you love and keep your favourite
              designs together in one personal collection.
            </p>

            <Link
              href="/products"
              className="mt-8 inline-block bg-[#211b16] px-8 py-4 text-[10px] uppercase tracking-[0.2em] text-[#f3e8d5] transition hover:bg-[#a17d4b]"
            >
              Discover Jewellery
            </Link>
          </section>

          <p className="mt-8 text-center text-xs tracking-wide text-[#81776b]">
            Keep the pieces that speak to you.
          </p>
        </>
      ) : (
        <section>
          <div className="mb-8 flex items-center justify-between border-b border-[#dfd2bd] pb-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#8b6b3d]">
              YOUR SAVED PIECES
            </p>

            <p className="text-xs text-[#70665b]">
              {items.length} {items.length === 1 ? "PIECE" : "PIECES"}
            </p>
          </div>


          {actionMessage && (
            <p
              role="status"
              className="mb-6 border border-[#dfd2bd] bg-[#fffaf2] px-4 py-3 text-xs leading-6 text-[#8b6b3d]"
            >
              {actionMessage}
            </p>
          )}

          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const imageUrl = item.featured_image
                ? item.featured_image.startsWith("http")
                  ? item.featured_image
                  : `${API_BASE_URL}/${item.featured_image.replace(/^\/+/, "")}`
                : null;

              return (
                <article key={item.id} className="group">
                  <div className="relative overflow-hidden bg-[#eee7dc]">
                    <Link href={`/products/${item.slug}`}>
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={item.name}
                          className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex aspect-[4/5] items-center justify-center font-serif text-2xl text-[#a17d4b]">
                          ELARVYN
                        </div>
                      )}
                    </Link>

                    <button
                      type="button"
                      onClick={() => removeFromWishlist(item.id)}
                      aria-label={`Remove ${item.name} from wishlist`}
                      title="Remove from wishlist"
                      className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#fffaf2] text-lg text-[#211a14] shadow-sm transition hover:bg-[#211a14] hover:text-white"
                    >
                      ×
                    </button>
                  </div>

                  <div className="pt-4">
                    <Link href={`/products/${item.slug}`}>
                      <h2 className="font-serif text-base text-[#211a14] transition hover:text-[#a17d4b]">
                        {item.name}
                      </h2>
                    </Link>

                    <p className="mt-2 text-sm text-[#211a14]">
                      {formatPrice(item.price)}
                    </p>

                    <Link
                      href={`/products/${item.slug}`}
                      className="mt-4 inline-block border-b border-[#a17d4b] pb-1 text-[10px] uppercase tracking-[0.15em] text-[#8b6b3d] transition hover:text-[#211a14]"
                    >
                      View Product
                    </Link>

                    <button
                      type="button"
                      onClick={() => moveToCart(item)}
                      disabled={movingId === String(item.id)}
                      className="mt-5 flex min-h-[48px] w-full items-center justify-center border border-[#211a14] bg-[#211a14] px-5 py-3 text-[10px] uppercase tracking-[0.2em] text-[#f8f5ef] transition duration-300 hover:border-[#a17d4b] hover:bg-[#a17d4b] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {movingId === String(item.id)
                        ? "ADDING TO BAG..."
                        : "MOVE TO BAG"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </AccountPageLayout>
  );
}

import Link from "next/link";
import AccountPageLayout from "@/app/account/AccountPageLayout";

export default function WishlistPage() {
  return (
    <AccountPageLayout
      title="My Wishlist"
      subtitle="A collection of pieces you love, saved for another moment."
    >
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
    </AccountPageLayout>
  );
}

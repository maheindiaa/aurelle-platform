import Link from "next/link";
import AccountPageLayout from "@/app/account/AccountPageLayout";

export default function OrdersPage() {
  return (
    <AccountPageLayout
      title="My Orders"
      subtitle="Your purchases, order details and delivery updates."
    >
      <div className="mb-6 flex flex-wrap gap-3">
        {[
          "All Orders",
          "Processing",
          "Shipped",
          "Delivered",
          "Cancelled",
        ].map((filter) => (
          <span
            key={filter}
            className={`border px-4 py-2 text-[10px] uppercase tracking-widest ${
              filter === "All Orders"
                ? "border-[#211b16] bg-[#211b16] text-[#f3e8d5]"
                : "border-[#ded7cb] bg-white text-[#70665b]"
            }`}
          >
            {filter}
          </span>
        ))}
      </div>

      <section className="border border-[#e5ded2] bg-white px-6 py-16 text-center shadow-sm sm:py-20">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#dfd2bd] font-serif text-4xl text-[#b18b57]">
          ♡
        </div>

        <p className="mt-7 text-[10px] uppercase tracking-[0.3em] text-[#a17d4b]">
          YOUR COLLECTION BEGINS HERE
        </p>

        <h2 className="mt-3 font-serif text-3xl text-[#211b16]">
          No orders yet
        </h2>

        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#70665b]">
          Your jewellery journey is waiting to begin. Discover timeless
          pieces crafted to become part of your story.
        </p>

        <Link
          href="/products"
          className="mt-8 inline-block bg-[#211b16] px-8 py-4 text-[10px] uppercase tracking-[0.2em] text-[#f3e8d5] transition hover:bg-[#a17d4b]"
        >
          Explore Jewellery
        </Link>
      </section>

      <p className="mt-8 text-center text-xs tracking-wide text-[#81776b]">
        Every piece tells a story.
      </p>
    </AccountPageLayout>
  );
}

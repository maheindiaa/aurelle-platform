"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Coupon = {
  id: number;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number | string;
  minimum_order_amount: number | string;
  maximum_discount: number | string | null;
  starts_at: string | null;
  expires_at: string | null;
};

type CouponApiResponse = {
  status: string;
  message?: string;
  data?: {
    coupons: Coupon[];
    total: number;
  };
};

export default function OffersPage() {
  const router = useRouter();

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  const formatPrice = (value: number | string) =>
    `₹${Number(value).toLocaleString("en-IN")}`;

  useEffect(() => {
    async function loadCoupons() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/coupons/available`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
          }
        );

        const result: CouponApiResponse =
          await response.json();

        if (!response.ok || result.status !== "success") {
          throw new Error(
            result.message || "Unable to load offers."
          );
        }

        setCoupons(result.data?.coupons || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load offers."
        );
      } finally {
        setLoading(false);
      }
    }

    loadCoupons();
  }, []);

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);

      window.setTimeout(() => {
        setCopiedCode("");
      }, 2000);
    } catch {
      setError("Unable to copy coupon code.");
    }
  }

  function applyInBag(code: string) {
    localStorage.setItem(
      "elarvyn_pending_coupon",
      code
    );

    router.push("/cart");
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] text-[#211a14]">
      <Header variant="inner" />

      {/* Hero */}
      <section className="px-5 pb-12 pt-36 text-center sm:px-8">
        <p className="text-[10px] tracking-[0.35em] text-[#a17c43]">
          ELARVYN · PRIVILEGES
        </p>

        <h1 className="mt-5 font-serif text-4xl sm:text-6xl">
          Offers & Privileges
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#82786d]">
          A little something extra for your
          treasured moments. Discover exclusive
          privileges on your favourite pieces.
        </p>
      </section>

      {/* Coupon Section */}
      <section className="mx-auto max-w-[1100px] px-5 pb-24 sm:px-8 lg:px-12">
        <div className="mb-10 flex items-end justify-between border-b border-[#ded5c8] pb-5">
          <div>
            <p className="text-[10px] tracking-[0.25em] text-[#a17c43]">
              EXCLUSIVE COUPONS
            </p>

            <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
              Available Offers
            </h2>
          </div>

          <span className="text-xs text-[#82786d]">
            {coupons.length}{" "}
            {coupons.length === 1 ? "offer" : "offers"}
          </span>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <p className="font-serif text-xl text-[#a17c43]">
              Discovering your privileges...
            </p>
          </div>
        ) : error ? (
          <div className="border border-[#ded5c8] bg-white/60 p-8 text-center">
            <p className="text-sm text-red-700">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="mt-5 border border-[#a17c43] px-6 py-3 text-xs tracking-widest text-[#a17c43] transition hover:bg-[#211a14] hover:text-white"
            >
              TRY AGAIN
            </button>
          </div>
        ) : coupons.length === 0 ? (
          <div className="border border-[#ded5c8] bg-white/60 py-20 text-center">
            <h3 className="font-serif text-2xl">
              No offers available right now
            </h3>

            <p className="mt-3 text-sm text-[#82786d]">
              Please visit again soon for new privileges.
            </p>

            <Link
              href="/"
              className="mt-7 inline-block border border-[#a17c43] px-7 py-3 text-xs tracking-widest text-[#a17c43] transition hover:bg-[#211a14] hover:text-white"
            >
              EXPLORE ELARVYN
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {coupons.map((coupon) => {
              const discount =
                coupon.discount_type === "percentage"
                  ? `${Number(coupon.discount_value)}% OFF`
                  : `${formatPrice(coupon.discount_value)} OFF`;

              return (
                <article
                  key={coupon.id}
                  className="group relative overflow-hidden border border-[#ded5c8] bg-[#fffdf9] transition duration-300 hover:border-[#b89a6a] hover:shadow-[0_15px_45px_rgba(48,35,20,0.08)]"
                >
                  <div className="grid grid-cols-[1fr_auto]">
                    {/* Offer Details */}
                    <div className="p-6 sm:p-8">
                      <p className="text-[9px] tracking-[0.25em] text-[#a17c43]">
                        ELARVYN PRIVILEGE
                      </p>

                      <h3 className="mt-4 font-serif text-3xl text-[#211a14]">
                        {discount}
                      </h3>

                      <p className="mt-3 max-w-xs text-sm leading-6 text-[#82786d]">
                        {coupon.description ||
                          "An exclusive privilege on your purchase."}
                      </p>

                      <p className="mt-5 text-[11px] text-[#82786d]">
                        Minimum purchase{" "}
                        <span className="font-medium text-[#211a14]">
                          {formatPrice(
                            coupon.minimum_order_amount
                          )}
                        </span>
                      </p>

                      {coupon.maximum_discount &&
                        Number(coupon.maximum_discount) > 0 && (
                          <p className="mt-1 text-[11px] text-[#82786d]">
                            Maximum discount{" "}
                            {formatPrice(
                              coupon.maximum_discount
                            )}
                          </p>
                        )}

                      {coupon.expires_at && (
                        <p className="mt-2 text-[10px] text-[#a17c43]">
                          Valid until{" "}
                          {new Date(
                            coupon.expires_at
                          ).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      )}
                    </div>

                    {/* Coupon Code */}
                    <div className="flex w-[105px] flex-col items-center justify-center border-l border-dashed border-[#cfc2af] bg-[#f4eee4] px-3 sm:w-[130px]">
                      <span className="text-[8px] tracking-[0.2em] text-[#a17c43]">
                        CODE
                      </span>

                      <span className="mt-3 break-all text-center text-xs font-semibold tracking-wider text-[#211a14] sm:text-sm">
                        {coupon.code}
                      </span>

                      <button
                        onClick={() => copyCode(coupon.code)}
                        className="mt-5 text-[9px] tracking-widest text-[#a17c43] underline underline-offset-4 transition hover:text-[#211a14]"
                      >
                        {copiedCode === coupon.code
                          ? "COPIED"
                          : "COPY CODE"}
                      </button>
                    </div>
                  </div>

                  {/* Apply Button */}
                  <div className="border-t border-[#ded5c8] p-5 sm:px-8">
                    <button
                      onClick={() => applyInBag(coupon.code)}
                      className="w-full bg-[#211a14] px-5 py-3.5 text-[10px] tracking-[0.2em] text-[#f8f5ef] transition hover:bg-[#a17c43]"
                    >
                      APPLY IN SHOPPING BAG
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

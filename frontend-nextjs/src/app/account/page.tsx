"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import { customerApi, type ApiResult } from "@/lib/customer-api";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  country_code: string;
};

function getCustomer(result: ApiResult): Customer | null {
  const candidate = result.customer ?? result.data ?? result;

  if (!candidate || typeof candidate !== "object") return null;

  const item = candidate as Record<string, unknown>;

  return {
    id: String(item.id ?? ""),
    name: String(item.name ?? ""),
    email: String(item.email ?? ""),
    phone: String(item.phone ?? ""),
    country_code: String(item.country_code ?? "+91"),
  };
}

const menuItems = [
  { label: "Overview", href: "/account", symbol: "⌂" },
  { label: "My Profile", href: "/account/profile", symbol: "♙" },
  { label: "My Orders", href: "/account/orders", symbol: "▤" },
  { label: "My Wishlist", href: "/account/wishlist", symbol: "♡" },
  { label: "Saved Addresses", href: "/account/addresses", symbol: "⌖" },
  { label: "Change Password", href: "/account/change-password", symbol: "⌑" },
];

export default function AccountPage() {
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadAccount = useCallback(async () => {
    try {
      setLoading(true);

      const result = await customerApi.me();

      if (!result.success) {
        throw new Error(result.message || "Unable to load your account.");
      }

      const customerData = getCustomer(result);

      if (!customerData) {
        throw new Error("Customer information was not returned by the server.");
      }

      setCustomer(customerData);
    } catch {
      setCustomer(null);
      router.replace("/login?redirect=/account");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  useEffect(() => {
    if (!logoutConfirmOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape" && !loggingOut) {
        setLogoutConfirmOpen(false);
        }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
        window.removeEventListener("keydown", handleKeyDown);
    };
  }, [logoutConfirmOpen, loggingOut]);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await customerApi.logout();
    } catch {
      // Redirect to login even if the logout request fails.
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  const initials =
    customer?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "E";

  if (loading) {
    return (
      <>
        <Header variant="inner" />
        <main className="min-h-[70vh] bg-[#f6f1e9] px-4 pb-12 pt-32 sm:px-6 sm:pt-36">
          <div className="mx-auto max-w-7xl animate-pulse">
            <div className="mb-7 h-7 w-52 rounded bg-stone-200" />
            <div className="grid gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
              <div className="h-64 rounded-sm bg-stone-200" />
              <div className="h-72 rounded-sm bg-stone-200" />
            </div>
          </div>
        </main>
      </>
    );
  }

  if (!customer) return null;

  return (
    <>
      <Header variant="inner" />

      <main className="min-h-screen bg-[#f6f1e9] px-3 pb-10 pt-32 sm:px-6 sm:pb-14 sm:pt-36 lg:px-8">
        <div className="mx-auto max-w-7xl">
          {/* Page heading and breadcrumb */}
          <div className="mb-5 border-b border-[#ded7cb] pb-5 sm:mb-8 sm:pb-7">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex flex-wrap items-center gap-2 text-[11px] text-[#716456] sm:mb-6 sm:text-xs"
            >
              <Link href="/" className="transition hover:text-[#a17d4b]">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link href="/account" className="transition hover:text-[#a17d4b]">
                My Account
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-[#211b16]">Overview</span>
            </nav>

            <p className="mb-1.5 text-[9px] font-medium uppercase tracking-[0.28em] text-[#a17d4b] sm:text-[10px] sm:tracking-[0.32em]">
              ELARVYN · PRIVATE CLIENT
            </p>

            <h1 className="font-serif text-[28px] leading-tight text-[#211b16] sm:text-4xl">
              My Account
            </h1>

            <p className="mt-1.5 max-w-xl text-xs leading-5 text-[#716456] sm:mt-2 sm:text-sm">
              Manage your personal details, orders and saved information.
            </p>
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-7">
            {/* Customer profile and account navigation */}
            <aside className="h-fit overflow-hidden border border-[#e5ded2] bg-white">
              {/* Compact customer profile */}
              <div className="flex items-center gap-3 border-b border-[#e9e3d9] px-4 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-6">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#211b16] font-serif text-lg text-[#e4c99c] sm:h-12 sm:w-12">
                  {initials}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-[#a17d4b]">
                    Welcome
                  </p>
                  <h2 className="mt-0.5 truncate font-serif text-base text-[#211b16] sm:text-lg">
                    {customer.name || "Customer"}
                  </h2>
                  <p className="mt-0.5 truncate text-[11px] text-[#82786c] sm:text-xs">
                    {customer.email}
                  </p>
                </div>
              </div>

              {/* Mobile account menu toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((open) => !open)}
                aria-expanded={mobileMenuOpen}
                aria-controls="account-navigation-panel"
                className="flex min-h-12 w-full items-center justify-between border border-[#e5ded2] bg-white px-4 py-3 text-left text-xs font-semibold text-[#302820] transition hover:bg-[#fbf9f5] lg:hidden"
              >
                <span className="flex items-center gap-3">
                  <span className="text-base text-[#a17d4b]">☷</span>
                  Account Menu
                </span>
                <span
                  aria-hidden="true"
                  className={`text-base text-[#9a7544] transition-transform duration-200 ${
                    mobileMenuOpen ? "rotate-180" : ""
                  }`}
                >
                 ⌄
                </span>
              </button>

              {/* Mobile: collapsible. Desktop: always visible. */}
              <div
                id="account-navigation-panel"
                className={`mt-2 overflow-hidden border border-[#e5ded2] bg-white p-2 sm:p-3 lg:mt-0 ${
                  mobileMenuOpen ? "block" : "hidden"
                } lg:block`}
              >
                <nav
                  aria-label="Account navigation"
                  className="flex flex-col gap-1"
                >
                  {menuItems.map((item) => {
                    const active = item.href === "/account";

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex min-h-10 items-center justify-between gap-3 rounded-sm px-3 py-2.5 text-xs font-medium transition sm:min-h-11 sm:px-4 sm:text-sm ${
                          active
                            ? "bg-[#f5f0e7] text-[#875f2e]"
                            : "text-[#302820] hover:bg-[#f8f6f1] hover:text-[#875f2e]"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <span className="w-4 shrink-0 text-center text-base text-[#a17d4b]">
                            {item.symbol}
                          </span>
                          {item.label}
                        </span>
                        <span aria-hidden="true" className="text-sm text-[#9a7544]">
                          ›
                        </span>
                      </Link>
                    );
                  })}
                </nav>

                <div className="mt-1 border-t border-[#e9e3d9] pt-1">
                  <button
                    type="button"
                    onClick={() => setLogoutConfirmOpen(true)}
                    disabled={loggingOut}
                    className="flex min-h-10 w-full items-center justify-between gap-3 rounded-sm px-3 py-2.5 text-left text-xs font-medium text-[#a04438] transition hover:bg-[#fff6f4] disabled:opacity-50 sm:min-h-11 sm:px-4 sm:text-sm"
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-4 text-center text-base">↗</span>
                      {loggingOut ? "Signing out..." : "Sign Out"}
                    </span>
                    <span aria-hidden="true">›</span>
                  </button>
                </div>
              </div>
            </aside>

            {/* Main dashboard content */}
            <section className="min-w-0">
              {/* Compact account shortcuts */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                <Link
                  href="/account/orders"
                  className="group flex min-h-[132px] flex-col border border-[#e5ded2] bg-white p-4 transition hover:border-[#c9a875] sm:min-h-[160px] sm:p-6"
                >
                  <span className="text-xl text-[#a17d4b] sm:text-2xl">▤</span>
                  <h3 className="mt-3 font-serif text-lg text-[#211b16] sm:mt-5 sm:text-xl">
                    My Orders
                  </h3>
                  <p className="mt-1 text-[11px] leading-5 text-[#716456] sm:mt-2 sm:text-xs sm:leading-6">
                    View purchases and track orders.
                  </p>
                  <p className="mt-auto pt-3 text-[9px] uppercase tracking-[0.16em] text-[#a17d4b] group-hover:underline sm:pt-5 sm:text-[10px] sm:tracking-[0.2em]">
                    View Orders →
                  </p>
                </Link>

                <Link
                  href="/account/wishlist"
                  className="group flex min-h-[132px] flex-col border border-[#e5ded2] bg-white p-4 transition hover:border-[#c9a875] sm:min-h-[160px] sm:p-6"
                >
                  <span className="text-xl text-[#a17d4b] sm:text-2xl">♡</span>
                  <h3 className="mt-3 font-serif text-lg text-[#211b16] sm:mt-5 sm:text-xl">
                    My Wishlist
                  </h3>
                  <p className="mt-1 text-[11px] leading-5 text-[#716456] sm:mt-2 sm:text-xs sm:leading-6">
                    Keep your favourite jewellery close.
                  </p>
                  <p className="mt-auto pt-3 text-[9px] uppercase tracking-[0.16em] text-[#a17d4b] group-hover:underline sm:pt-5 sm:text-[10px] sm:tracking-[0.2em]">
                    Explore Wishlist →
                  </p>
                </Link>

                <Link
                  href="/account/addresses"
                  className="group col-span-2 flex min-h-[94px] items-center gap-4 border border-[#e5ded2] bg-white p-4 transition hover:border-[#c9a875] sm:min-h-[120px] sm:p-6 xl:col-span-1 xl:block"
                >
                  <span className="text-xl text-[#a17d4b] sm:text-2xl">⌖</span>
                  <div className="min-w-0 flex-1 xl:flex-none">
                    <h3 className="font-serif text-lg text-[#211b16] sm:mt-3 sm:text-xl xl:mt-5">
                      Saved Addresses
                    </h3>
                    <p className="mt-1 text-[11px] leading-5 text-[#716456] sm:text-xs sm:leading-6">
                      Manage your delivery information.
                    </p>
                  </div>
                  <span className="shrink-0 text-[9px] uppercase tracking-[0.12em] text-[#a17d4b] group-hover:underline sm:text-[10px] sm:tracking-[0.16em] xl:mt-4">
                    Manage →
                  </span>
                </Link>
              </div>

              {/* Customer information */}
              <div className="mt-4 border border-[#e5ded2] bg-white sm:mt-7">
                <div className="flex items-center justify-between gap-3 border-b border-[#e9e3d9] px-4 py-4 sm:px-8 sm:py-5">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.22em] text-[#a17d4b] sm:text-[10px] sm:tracking-[0.25em]">
                      Personal details
                    </p>
                    <h3 className="mt-1 font-serif text-lg text-[#211b16] sm:text-xl">
                      Account Information
                    </h3>
                  </div>

                  <Link
                    href="/account/profile"
                    className="shrink-0 text-[9px] uppercase tracking-[0.12em] text-[#9a7544] hover:underline sm:text-[10px] sm:tracking-[0.16em]"
                  >
                    Edit Profile →
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-5 px-4 py-5 sm:gap-6 sm:px-8 sm:py-7">
                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-[#968a7b] sm:text-[10px] sm:tracking-[0.18em]">
                      Full Name
                    </p>
                    <p className="mt-1.5 break-words text-xs text-[#302820] sm:mt-2 sm:text-sm">
                      {customer.name || "Not provided"}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-[#968a7b] sm:text-[10px] sm:tracking-[0.18em]">
                      Email Address
                    </p>
                    <p className="mt-1.5 break-all text-xs text-[#302820] sm:mt-2 sm:text-sm">
                      {customer.email || "Not provided"}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-[#968a7b] sm:text-[10px] sm:tracking-[0.18em]">
                      Mobile Number
                    </p>
                    <p className="mt-1.5 break-words text-xs text-[#302820] sm:mt-2 sm:text-sm">
                      {customer.phone
                        ? `${customer.country_code} ${customer.phone}`
                        : "Not provided"}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-[#968a7b] sm:text-[10px] sm:tracking-[0.18em]">
                      Customer ID
                    </p>
                    <p className="mt-1.5 break-all text-xs text-[#302820] sm:mt-2 sm:text-sm">
                      {customer.id || "—"}
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-5 text-center font-serif text-xs italic text-[#a09587] sm:mt-7 sm:text-sm">
                Timeless by design. Eternal by nature.
              </p>
            </section>
          </div>
        </div>
      </main>

      {/* Customer Logout Confirmation Modal */}
      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !loggingOut
            ) {
              setLogoutConfirmOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-logout-title"
            aria-describedby="customer-logout-description"
            className="w-full max-w-[390px] border border-[#e5d9c8] bg-[#f8f5ef] px-5 py-6 text-center shadow-[0_20px_70px_rgba(0,0,0,0.3)] sm:px-7 sm:py-7"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#dfc9a8] bg-[#f3ecdf] text-2xl text-[#946c39]">
              ↪
            </div>

            <h2
              id="customer-logout-title"
              className="mt-4 font-serif text-2xl text-[#211b16]"
            >
              Log out of ELARVYN?
            </h2>

            <p
              id="customer-logout-description"
              className="mx-auto mt-2 max-w-[290px] text-xs leading-6 text-[#6f6255] sm:text-sm"
            >
              You are signed in as{" "}
              <span className="font-semibold text-[#302820]">
                {customer.name || "Customer"}
              </span>
              . You will need to log in again to access your account.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex min-h-11 w-full items-center justify-center bg-[#211b16] px-5 py-3 text-xs font-semibold tracking-[0.12em] text-[#f3e5ce] transition hover:bg-[#3a2d21] disabled:opacity-60 sm:text-sm"
              >
                {loggingOut ? "LOGGING OUT..." : "LOG OUT"}
              </button>

              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                disabled={loggingOut}
                className="flex min-h-11 w-full items-center justify-center border border-[#d9cdbd] bg-transparent px-5 py-3 text-xs font-medium text-[#5d5145] transition hover:bg-[#eee7dc] disabled:opacity-60 sm:text-sm"
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      )}

    </>
  );
}

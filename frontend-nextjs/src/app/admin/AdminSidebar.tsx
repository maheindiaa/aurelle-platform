
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
const PROFILE_KEY = "elarvyn_admin_avatar";

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role?: string;
  role_slug?: string;
};

const navigation = [
  {
    title: "OVERVIEW",
    items: [{ label: "Dashboard", href: "/admin", icon: "▦" }],
  },
  {
    title: "CATALOGUE",
    items: [
      { label: "Products", href: "/admin/products", icon: "◇" },
      { label: "Categories", href: "/admin/categories", icon: "▤" },
      { label: "Materials", href: "/admin/materials", icon: "✧" },
      { label: "Collections", href: "/admin/collections", icon: "◈" },
    ],
  },
  {
    title: "INVENTORY",
    items: [{ label: "Inventory", href: "/admin/inventory", icon: "▧" }],
  },
  {
    title: "SALES",
    items: [
      { label: "Orders", href: "/admin/orders", icon: "▱" },
      { label: "Customers", href: "/admin/customers", icon: "♙" },
      { label: "Promotions", href: "/admin/promotions", icon: "✧" },
      { label: "Coupons", href: "/admin/coupons", icon: "◇" },
      { label: "Reviews", href: "/admin/reviews", icon: "☆" },
    ],
  },
  {
    title: "CONTENT & SETTINGS",
    items: [
      { label: "Homepage Campaigns", href: "/admin/campaigns", icon: "▣" },
      { label: "Analytics", href: "/admin/analytics", icon: "▥" },
      { label: "Store Admins", href: "/admin/store-admins", icon: "✦" },
      { label: "Settings", href: "/admin/settings", icon: "⚙" },
    ],
  },
];

const paymentItems = [
  {
    label: "Payment Verification",
    href: "/admin/payments/verification",
    icon: "✓",
  },
  {
    label: "UPI Payment Settings",
    href: "/admin/payments/upi-settings",
    icon: "₹",
  },
  {
    label: "QR Code Management",
    href: "/admin/payments/qr-codes",
    icon: "▦",
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [paymentsOpen, setPaymentsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [avatar, setAvatar] = useState("M");

  // Account dropdown references
  const desktopAccountRef = useRef<HTMLDivElement>(null);
  const mobileAccountRef = useRef<HTMLDivElement>(null);

  const displayName = admin?.name || "ELARVYN Admin";

  const loadAdminSession = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/admin/me`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (!response.ok) {
        setAdmin(null);
        return;
      }

      const data = await response.json();
      setAdmin(data?.admin || null);
    } catch {
      setAdmin(null);
    } finally {
      setSessionLoading(false);
    }
  }, []);

  // Load admin authentication and avatar
  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const response = await fetch(`${API}/api/admin/me`, {
          credentials: "include",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (!response.ok) {
          if (active) setAdmin(null);
          return;
        }

        const data = await response.json();

        if (active) {
          setAdmin(data?.admin || null);
        }
      } catch {
        if (active) setAdmin(null);
      } finally {
        if (active) setSessionLoading(false);
      }

      if (active) {
        const savedAvatar = localStorage.getItem(PROFILE_KEY);
        if (savedAvatar) setAvatar(savedAvatar);
      }
    }

    initialize();

    const syncAvatar = () => {
      setAvatar(localStorage.getItem(PROFILE_KEY) || "M");
    };

    window.addEventListener("elarvyn-avatar-updated", syncAvatar);

    return () => {
      active = false;
      window.removeEventListener("elarvyn-avatar-updated", syncAvatar);
    };
  }, []);

  // Expand payment section automatically
  useEffect(() => {
    if (pathname.startsWith("/admin/payments")) {
      setPaymentsOpen(true);
    }
  }, [pathname]);

  // Close responsive menus after navigation
  useEffect(() => {
    setOpen(false);
    setAccountOpen(false);
    setMobileAccountOpen(false);
  }, [pathname]);

  // Close account dropdown on outside click/touch and Escape
  useEffect(() => {
    if (!accountOpen && !mobileAccountOpen) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;

      if (
        accountOpen &&
        desktopAccountRef.current &&
        !desktopAccountRef.current.contains(target)
      ) {
        setAccountOpen(false);
      }

      if (
        mobileAccountOpen &&
        mobileAccountRef.current &&
        !mobileAccountRef.current.contains(target)
      ) {
        setMobileAccountOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setMobileAccountOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountOpen, mobileAccountOpen]);

  // Admin logout
  async function handleLogout() {
    setLoggingOut(true);

    try {
      const csrfResponse = await fetch(`${API}/api/admin/csrf`, {
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      if (!csrfResponse.ok) {
        throw new Error("Could not get security token.");
      }

      const csrfData = await csrfResponse.json();
      const csrfHash = csrfData?.csrf?.hash;

      if (!csrfHash) {
        throw new Error("Security token missing.");
      }

      const response = await fetch(`${API}/api/admin/logout`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-TOKEN": csrfHash,
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      localStorage.removeItem(PROFILE_KEY);

      setAdmin(null);
      setAvatar("M");
      setAccountOpen(false);
      setMobileAccountOpen(false);
      setLogoutOpen(false);
      setOpen(false);
      setLoggingOut(false);

      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      console.error("Admin logout error:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Unable to log out. Please try again."
      );
      setLoggingOut(false);
    }
  }

  // Avatar component
  function Avatar({ size = "large" }: { size?: "small" | "large" }) {
    const dimension =
      size === "small" ? "h-9 w-9 text-sm" : "h-10 w-10 text-lg";

    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#c9a875]/40 bg-[#c9a875]/15 text-[#e7d1a9] ${dimension}`}
      >
        {avatar.startsWith("data:image") ? (
          <img
            src={avatar}
            alt="Admin avatar"
            className="h-full w-full object-cover"
          />
        ) : (
          avatar
        )}
      </div>
    );
  }

  // Admin account dropdown
  function AccountMenu({ mobile = false }: { mobile?: boolean }) {
    return (
      <div
        className={`z-[80] rounded-xl border border-[#c9a875]/25 bg-[#211912] p-3 shadow-2xl ${
          mobile
            ? "absolute right-0 top-[calc(100%+8px)] w-[min(290px,calc(100vw-24px))]"
            : "absolute bottom-[calc(100%+10px)] left-3 right-3"
        }`}
      >
        <div className="flex items-center gap-3 border-b border-[#c9a875]/15 px-2 pb-4">
          <Avatar />

          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#eee9df]">
              {admin?.name}
            </p>

            <p className="truncate text-[10px] text-[#a99a87]">
              {admin?.email}
            </p>

            <p className="mt-1 text-[9px] tracking-wider text-[#c9a875]">
              {admin?.role || admin?.role_slug || "Administrator"}
            </p>
          </div>
        </div>

        <div className="space-y-1 pt-2">
          <Link
            href="/admin/profile"
            onClick={() => {
              setAccountOpen(false);
              setMobileAccountOpen(false);
              setOpen(false);
            }}
            className="flex min-h-11 items-center gap-3 rounded-md px-3 py-3 text-sm text-[#d8cbb9] transition hover:bg-white/5 hover:text-white"
          >
            <span>♙</span> My Profile
          </Link>

          <Link
            href="/admin/settings"
            onClick={() => {
              setAccountOpen(false);
              setMobileAccountOpen(false);
              setOpen(false);
            }}
            className="flex min-h-11 items-center gap-3 rounded-md px-3 py-3 text-sm text-[#d8cbb9] transition hover:bg-white/5 hover:text-white"
          >
            <span>⚙</span> Settings
          </Link>

          <button
            type="button"
            onClick={() => {
              setAccountOpen(false);
              setMobileAccountOpen(false);
              setLogoutOpen(true);
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-3 text-sm text-[#e4a18d] transition hover:bg-[#9b4938]/10"
          >
            <span>↪</span> Log out
          </button>
        </div>
      </div>
    );
  }

  // Main sidebar content
  const sidebar = (
    <aside className="flex h-full w-72 max-w-[85vw] shrink-0 flex-col border-r border-[#c9a875]/15 bg-[#17120e] text-[#eee9df]">
      {/* Brand */}
      <div className="border-b border-[#c9a875]/15 px-7 py-7">
        <Link href="/admin" onClick={() => setOpen(false)}>
          <div className="font-serif text-2xl tracking-[0.32em] text-[#e7d1a9]">
            ELARVYN
          </div>

          <div className="mt-2 text-[9px] tracking-[0.25em] text-[#9b8a75]">
            FINE JEWELLERY HOUSE
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-6">
        {navigation.map((group) => (
          <div key={group.title} className="mb-7">
            <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.2em] text-[#927d64]">
              {group.title}
            </p>

            <nav className="space-y-1">
              {group.items.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href ||
                      pathname.startsWith(item.href + "/");

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-11 items-center gap-3 rounded-md px-3 py-3 text-[13px] transition ${
                      active
                        ? "border border-[#c9a875]/25 bg-[#c9a875]/10 text-[#e7d1a9]"
                        : "text-[#b8ad9e] hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="w-5 text-center text-base">
                      {item.icon}
                    </span>

                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Payment Management */}
            {group.title === "SALES" && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setPaymentsOpen((value) => !value)}
                  aria-expanded={paymentsOpen}
                  className={`flex min-h-11 w-full items-center justify-between rounded-lg border px-3 py-3 transition ${
                    pathname.startsWith("/admin/payments")
                      ? "border-[#c9a875]/35 bg-[#c9a875]/10 text-[#e7d1a9]"
                      : "border-[#c9a875]/20 bg-[#211912] text-[#eee9df] hover:bg-white/5"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="text-lg text-[#e7d1a9]">₹</span>

                    <span className="text-[12px] font-semibold">
                      Payment Management
                    </span>
                  </span>

                  <span
                    className={`text-[#c9a875] transition-transform duration-300 ${
                      paymentsOpen ? "rotate-180" : ""
                    }`}
                  >
                    ⌄
                  </span>
                </button>

                {paymentsOpen && (
                  <div className="mt-2 space-y-1 border-l border-[#c9a875]/30 pl-3">
                    {paymentItems.map((item) => {
                      const active = pathname === item.href;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={`flex min-h-11 items-center gap-3 rounded-md px-3 py-3 text-[12px] transition ${
                            active
                              ? "bg-[#c9a875]/15 text-[#e7d1a9]"
                              : "text-[#b8ad9e] hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <span className="w-4 text-center text-[#c9a875]">
                            {item.icon}
                          </span>

                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Admin Account */}
      <div
        ref={desktopAccountRef}
        className="relative border-t border-[#c9a875]/15 p-3"
      >
        {admin && accountOpen && <AccountMenu />}

        {sessionLoading ? (
          <div className="rounded-md border border-[#c9a875]/15 px-3 py-4 text-center text-xs text-[#9b8a75]">
            Checking account...
          </div>
        ) : admin ? (
          <button
            type="button"
            onClick={() => setAccountOpen((value) => !value)}
            aria-expanded={accountOpen}
            aria-controls="elarvyn-desktop-account-menu"
            className={`flex min-h-14 w-full items-center gap-3 rounded-md border p-3 text-left transition ${
              accountOpen
                ? "border-[#c9a875]/35 bg-[#c9a875]/10"
                : "border-transparent hover:border-[#c9a875]/20 hover:bg-white/5"
            }`}
          >
            <Avatar />

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-[#eee9df]">
                {admin.name}
              </p>

              <p className="truncate text-[10px] text-[#9b8a75]">
                {admin.role || admin.role_slug || "Administrator"}
              </p>
            </div>

            <span className="text-xs text-[#c9a875]">
              {accountOpen ? "⌄" : "⌃"}
            </span>
          </button>
        ) : (
          <Link
            href="/admin/login"
            className="flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#c9a875] px-4 py-3 text-sm font-semibold text-[#17120e] shadow-md transition hover:-translate-y-0.5 hover:bg-[#e7d1a9]"
          >
            ↗ Login to Admin
          </Link>
        )}

        <div className="px-3 pb-1 pt-3">
          <p className="font-serif text-sm italic text-[#c9a875]">
            Timeless by Design.
          </p>

          <p className="mt-1 text-[9px] tracking-[0.18em] text-[#817568]">
            ELARVYN ADMINISTRATION
          </p>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="fixed left-0 top-0 z-40 hidden h-screen lg:block">
        {sidebar}
      </div>

      {/* Mobile Header */}
      <header className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-[#c9a875]/20 bg-[#17120e] px-4 text-[#eee9df] lg:hidden">
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMobileAccountOpen(false);
          }}
          aria-label="Open navigation"
          className="flex h-10 w-10 items-center justify-center text-2xl text-[#e7d1a9]"
        >
          ☰
        </button>

        <Link
          href="/admin"
          className="font-serif text-lg tracking-[0.2em] text-[#e7d1a9]"
        >
          ELARVYN
        </Link>

        {/* Mobile Account Dropdown Wrapper */}
        <div ref={mobileAccountRef} className="relative">
          {sessionLoading ? (
            <div className="h-9 w-9 rounded-full border border-[#c9a875]/20" />
          ) : admin ? (
            <button
              type="button"
              onClick={() =>
                setMobileAccountOpen((value) => !value)
              }
              aria-label="Open account menu"
              aria-expanded={mobileAccountOpen}
              aria-controls="elarvyn-mobile-account-menu"
              className="rounded-full transition hover:ring-2 hover:ring-[#c9a875]/40"
            >
              <Avatar size="small" />
            </button>
          ) : (
            <Link
              href="/admin/login"
              className="rounded-md bg-[#c9a875] px-3 py-2 text-xs font-semibold text-[#17120e] transition hover:bg-[#e7d1a9]"
            >
              Login
            </Link>
          )}

          {admin && mobileAccountOpen && (
            <AccountMenu mobile />
          )}
        </div>
      </header>

      {/* Mobile Sidebar Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/65"
          />

          <div className="relative h-full w-[min(288px,85vw)] animate-in slide-in-from-left duration-200">
            {sidebar}

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-4 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-xl text-[#e7d1a9] transition hover:bg-white/10"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Logout Confirmation */}
      {logoutOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="my-auto w-full max-w-md rounded-xl border border-[#c9a875]/30 bg-[#f8f5ef] p-6 text-[#211912] shadow-2xl sm:p-7"
          >
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#c9a875]/40 bg-[#c9a875]/10 text-2xl text-[#8a6841]">
              ↪
            </div>

            <h2
              id="logout-title"
              className="text-center font-serif text-2xl"
            >
              Log out of ELARVYN?
            </h2>

            <p className="mt-3 text-center text-sm leading-6 text-[#766b5e]">
              You are signed in as <strong>{displayName}</strong>.
              You will need to log in again to access the admin panel.
            </p>

            <div className="mt-7 flex flex-col gap-3">
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="min-h-12 w-full rounded-md bg-[#17120e] px-5 py-3 text-sm font-medium tracking-wide text-[#e7d1a9] transition hover:bg-[#302318] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loggingOut ? "Logging Out..." : "Log Out"}
              </button>

              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutOpen(false)}
                className="min-h-12 w-full rounded-md border border-[#d8cfc1] px-5 py-3 text-sm text-[#514638] transition hover:bg-[#eee8dd] disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

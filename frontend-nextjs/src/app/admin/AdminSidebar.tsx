"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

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
      { label: "Payments", href: "/admin/payments", icon: "₹" },
      { label: "Promotions", href: "/admin/promotions", icon: "✧" },
      { label: "Reviews", href: "/admin/reviews", icon: "☆" },
    ],
  },
  {
    title: "CONTENT & SETTINGS",
    items: [
      { label: "Homepage Campaigns", href: "/admin/campaigns", icon: "▣" },
      { label: "Analytics", href: "/admin/analytics", icon: "▥" },
      { label: "Settings", href: "/admin/settings", icon: "⚙" },
    ],
  },
];

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role?: string;
  role_slug?: string;
};

const PROFILE_KEY = "elarvyn_admin_avatar";

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [avatar, setAvatar] = useState("M");

  useEffect(() => {
    let active = true;

    fetch(`${API}/api/admin/me`, {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Session unavailable");
        return res.json();
      })
      .then((data) => {
        if (active && data.admin) setAdmin(data.admin);
      })
      .catch(() => {
        // Keep the sidebar usable; protected pages handle session expiry.
      });

    const savedAvatar = localStorage.getItem(PROFILE_KEY);
    if (savedAvatar) setAvatar(savedAvatar);

    const syncAvatar = () => {
      setAvatar(localStorage.getItem(PROFILE_KEY) || "M");
    };

    window.addEventListener("elarvyn-avatar-updated", syncAvatar);

    return () => {
      active = false;
      window.removeEventListener("elarvyn-avatar-updated", syncAvatar);
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      const csrfResponse = await fetch(`${API}/api/admin/csrf`, {
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      if (!csrfResponse.ok) throw new Error("Could not get security token");

      const csrfData = await csrfResponse.json();
      const csrfHash = csrfData?.csrf?.hash;

      if (!csrfHash) throw new Error("Security token missing");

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

      if (!response.ok) throw new Error("Logout failed");

      localStorage.removeItem(PROFILE_KEY);
      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      console.error("Admin logout error:", error);
      alert("Unable to log out. Please try again.");
      setLoggingOut(false);
      setLogoutOpen(false);
    }
  }

  const displayName = admin?.name || "ELARVYN Admin";
  const displayEmail = admin?.email || "Admin account";
  const displayId = admin?.id ? `ID: ${admin.id}` : "Administrator";

  const sidebar = (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-[#c9a875]/15 bg-[#17120e] text-[#eee9df]">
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

      <div className="flex-1 overflow-y-auto px-4 py-6">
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
                    className={`flex items-center gap-3 rounded-md px-3 py-3 text-[13px] transition ${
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
          </div>
        ))}
      </div>

      {/* ADMIN ACCOUNT */}
      <div className="relative border-t border-[#c9a875]/15 p-3">
        {accountOpen && (
          <div className="absolute bottom-[calc(100%+10px)] left-3 right-3 z-[60] rounded-lg border border-[#c9a875]/25 bg-[#211912] p-3 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-[#c9a875]/15 px-2 pb-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#c9a875]/40 bg-[#c9a875]/15 text-xl text-[#e7d1a9]">
                {avatar.startsWith("data:image") ? (
                  <img src={avatar} alt="Admin avatar" className="h-full w-full object-cover" />
                ) : (
                  avatar
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#eee9df]">
                  {displayName}
                </p>
                <p className="truncate text-[10px] text-[#a99a87]">
                  {displayEmail}
                </p>
                <p className="mt-1 text-[9px] tracking-wider text-[#c9a875]">
                  {displayId}
                </p>
              </div>
            </div>

            <div className="space-y-1 pt-2">
              <Link
                href="/admin/profile"
                onClick={() => {
                  setAccountOpen(false);
                  setOpen(false);
                }}
                className="flex items-center gap-3 rounded-md px-3 py-3 text-sm text-[#d8cbb9] hover:bg-white/5 hover:text-white"
              >
                <span>♙</span> My Profile
              </Link>

              <Link
                href="/admin/settings"
                onClick={() => {
                  setAccountOpen(false);
                  setOpen(false);
                }}
                className="flex items-center gap-3 rounded-md px-3 py-3 text-sm text-[#d8cbb9] hover:bg-white/5 hover:text-white"
              >
                <span>⚙</span> Settings
              </Link>

              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  setLogoutOpen(true);
                }}
                className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-sm text-[#e4a18d] hover:bg-[#9b4938]/10"
              >
                <span>↪</span> Log out
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAccountOpen((value) => !value)}
          className={`flex w-full items-center gap-3 rounded-md border p-3 text-left transition ${
            accountOpen
              ? "border-[#c9a875]/35 bg-[#c9a875]/10"
              : "border-transparent hover:border-[#c9a875]/20 hover:bg-white/5"
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#c9a875]/40 bg-[#c9a875]/15 text-lg text-[#e7d1a9]">
            {avatar.startsWith("data:image") ? (
              <img src={avatar} alt="Admin avatar" className="h-full w-full object-cover" />
            ) : (
              avatar
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-[#eee9df]">
              {displayName}
            </p>
            <p className="truncate text-[10px] text-[#9b8a75]">
              {displayEmail}
            </p>
          </div>

          <span className="text-xs text-[#c9a875]">
            {accountOpen ? "⌄" : "⌃"}
          </span>
        </button>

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
      <div
        className="fixed left-0 top-0 z-40 hidden h-screen lg:block"
        onClick={(event) => {
          if (
            accountOpen &&
            !(event.target as HTMLElement).closest("[data-account-area]")
          ) {
            setAccountOpen(false);
          }
        }}
      >
        {sidebar}
      </div>

      {/* MOBILE HEADER */}
      <div className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-[#c9a875]/20 bg-[#17120e] px-5 text-[#eee9df] lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          className="text-2xl text-[#e7d1a9]"
        >
          ☰
        </button>

        <Link href="/admin" className="font-serif tracking-[0.2em] text-[#e7d1a9]">
          ELARVYN
        </Link>

        <button
          type="button"
          onClick={() => setAccountOpen((value) => !value)}
          className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#c9a875]/40 bg-[#c9a875]/15 text-[#e7d1a9]"
        >
          {avatar.startsWith("data:image") ? (
            <img src={avatar} alt="Admin avatar" className="h-full w-full object-cover" />
          ) : (
            avatar
          )}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/65"
          />
          <div className="relative h-full w-[min(288px,85vw)]">
            {sidebar}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="absolute right-4 top-5 text-xl text-[#e7d1a9]"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* CENTERED LOGOUT CONFIRMATION */}
      {logoutOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="w-full max-w-md rounded-xl border border-[#c9a875]/30 bg-[#f8f5ef] p-7 text-[#211912] shadow-2xl"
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
                className="w-full rounded-md bg-[#17120e] px-5 py-3 text-sm font-medium tracking-wide text-[#e7d1a9] transition hover:bg-[#302318] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loggingOut ? "LOGGING OUT..." : "LOG OUT"}
              </button>

              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutOpen(false)}
                className="w-full rounded-md border border-[#d8cfc1] px-5 py-3 text-sm text-[#514638] transition hover:bg-[#eee8dd] disabled:opacity-50"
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

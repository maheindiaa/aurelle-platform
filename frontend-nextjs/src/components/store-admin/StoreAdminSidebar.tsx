"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  fetchStoreAdminCsrf,
  hasStorePermission,
  STORE_ADMIN_API_BASE,
} from "@/lib/store-admin/api";
import { useStoreAdmin } from "./StoreAdminContext";

type NavItem = {
  label: string;
  href: string;
  icon: string;
  permission?: string;
  exact?: boolean;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        href: "/store-admin/dashboard",
        icon: "▦",
        permission: "store.dashboard.view",
        exact: true,
      },
    ],
  },
  {
    title: "CATALOG",
    items: [
      {
        label: "Products",
        href: "/store-admin/products",
        icon: "◇",
        permission: "store.products.view",
        exact: true,
      },
      {
        label: "Add Product",
        href: "/store-admin/products/new",
        icon: "＋",
        permission: "store.products.create",
      },
      {
        label: "Categories",
        href: "/store-admin/categories",
        icon: "▤",
        permission: "store.categories.view",
      },
      {
        label: "Collections",
        href: "/store-admin/collections",
        icon: "◈",
        permission: "store.collections.view",
      },
    ],
  },
  {
    title: "INVENTORY",
    items: [
      {
        label: "Inventory Overview",
        href: "/store-admin/inventory",
        icon: "▧",
        permission: "store.inventory.view",
        exact: true,
      },
      {
        label: "Low Stock Alerts",
        href: "/store-admin/inventory?filter=low_stock",
        icon: "△",
        permission: "store.inventory.view",
      },
      {
        label: "Inventory History",
        href: "/store-admin/inventory/history",
        icon: "◷",
        permission: "store.inventory.view",
      },
    ],
  },
  {
    title: "SALES",
    items: [
      {
        label: "Orders",
        href: "/store-admin/orders",
        icon: "▱",
        permission: "store.orders.view",
      },
    ],
  },
  {
    title: "CUSTOMERS",
    items: [
      {
        label: "Customers",
        href: "/store-admin/customers",
        icon: "♙",
        permission: "store.customers.view",
      },
    ],
  },
  {
    title: "APPOINTMENTS",
    items: [
      {
        label: "Store Appointments",
        href: "/store-admin/appointments",
        icon: "✦",
        permission: "store.appointments.view",
      },
    ],
  },
  {
    title: "REPORTS",
    items: [
      {
        label: "Sales Reports",
        href: "/store-admin/reports/sales",
        icon: "▥",
        permission: "store.reports.view",
      },
      {
        label: "Product Reports",
        href: "/store-admin/reports/products",
        icon: "◇",
        permission: "store.reports.view",
      },
      {
        label: "Inventory Reports",
        href: "/store-admin/reports/inventory",
        icon: "▧",
        permission: "store.reports.view",
      },
      {
        label: "Order Reports",
        href: "/store-admin/reports/orders",
        icon: "▤",
        permission: "store.reports.view",
      },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      {
        label: "My Profile",
        href: "/store-admin/account",
        icon: "♙",
        exact: true,
      },
      {
        label: "Change Password",
        href: "/store-admin/account?tab=password",
        icon: "⚿",
      },
      {
        label: "Activity History",
        href: "/store-admin/account?tab=activity",
        icon: "◷",
      },
    ],
  },
];

export default function StoreAdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { admin, store } = useStoreAdmin();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const csrf = await fetchStoreAdminCsrf();
      await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/logout`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({}),
      });
    } catch {
      // Proceed to login even if session already expired
    } finally {
      setLoggingOut(false);
      setLogoutOpen(false);
      router.replace("/store-admin/login");
      router.refresh();
    }
  }

  const sidebarContent = (
    <aside className="flex h-full w-72 max-w-[85vw] flex-col border-r border-[#c9a875]/20 bg-[#17120e] text-[#eee9df]">
      {/* Brand */}
      <div className="border-b border-[#c9a875]/15 px-6 py-6">
        <Link href="/store-admin/dashboard" onClick={() => setMobileOpen(false)}>
          <div className="font-serif text-2xl tracking-[0.3em] text-[#e7d1a9]">
            ELARVYN
          </div>
          <div className="mt-1.5 text-[10px] tracking-[0.22em] text-[#b39b74]">
            FINE JEWELLERY HOUSE
          </div>
        </Link>

        {store && (
          <div className="mt-4 border border-[#c9a875]/25 bg-[#221a14] px-3 py-2">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#c9a875]">
              ASSIGNED BOUTIQUE
            </p>
            <p className="mt-0.5 truncate text-xs font-medium text-[#f5efe4]">
              {store.name}
            </p>
            {store.city && (
              <p className="truncate text-[11px] text-[#a79884]">{store.city}</p>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) =>
              !item.permission || hasStorePermission(admin?.permissions, item.permission)
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title} className="mb-6">
              <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.2em] text-[#9b8669]">
                {group.title}
              </p>
              <nav className="space-y-1">
                {visibleItems.map((item) => {
                  const [baseHref, queryString] = item.href.split("?");

              const itemQuery = new URLSearchParams(queryString || "");

              const queryMatches = Array.from(itemQuery.entries()).every(
                ([key, value]) => searchParams.get(key) === value
              );

              const hasQuery = itemQuery.size > 0;

              // Check whether another sidebar item with the same path
              // matches the current query parameters.
              const matchingQueryItemExists = visibleItems.some((otherItem: NavItem) => {
                const [otherPath, otherQueryString] = otherItem.href.split("?");

                if (otherPath !== baseHref || !otherQueryString) {
                  return false;
                }

                const otherQuery = new URLSearchParams(otherQueryString);

                return Array.from(otherQuery.entries()).every(
                  ([key, value]) => searchParams.get(key) === value
                );
              });

              const active = hasQuery
                ? pathname === baseHref && queryMatches
                : (item.exact
                    ? pathname === baseHref
                    : pathname === baseHref || pathname.startsWith(`${baseHref}/`))
                  && !matchingQueryItemExists;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex min-h-[40px] items-center gap-3 px-3 py-2 text-[13px] transition ${
                        active
                          ? "border border-[#c9a875]/35 bg-[#c9a875]/15 text-[#e7d1a9]"
                          : "border border-transparent text-[#c4b8a8] hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <span className="w-5 text-center text-sm text-[#c9a875]">
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          );
        })}

        {/* Logout item in navigation */}
        <div className="mt-2 border-t border-[#c9a875]/15 pt-4">
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="flex min-h-[40px] w-full items-center gap-3 px-3 py-2 text-left text-[13px] text-[#e4a18d] transition hover:bg-[#9b4938]/15"
          >
            <span className="w-5 text-center text-sm">↪</span>
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Footer Identity */}
      {admin && (
        <div className="border-t border-[#c9a875]/15 bg-[#130f0c] px-5 py-4">
          <p className="truncate text-xs font-medium text-[#eee9df]">{admin.name}</p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-[#c9a875]">
            {admin.user_id}
          </p>
          <p className="mt-1 text-[10px] tracking-[0.16em] text-[#8a7d6d]">
            STORE ADMINISTRATOR
          </p>
        </div>
      )}
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <div className="fixed left-0 top-0 z-40 hidden h-screen lg:block">
        {sidebarContent}
      </div>

      {/* Mobile Top Bar */}
      <header className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-[#c9a875]/20 bg-[#17120e] px-4 text-[#eee9df] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open store navigation"
          className="flex h-10 w-10 items-center justify-center text-2xl text-[#e7d1a9]"
        >
          ☰
        </button>

        <Link
          href="/store-admin/dashboard"
          className="font-serif text-lg tracking-[0.22em] text-[#e7d1a9]"
        >
          ELARVYN
        </Link>

        <Link
          href="/store-admin/account"
          className="border border-[#c9a875]/40 px-2.5 py-1 font-mono text-xs text-[#e7d1a9]"
        >
          {admin?.user_id || "STORE"}
        </Link>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/65"
          />
          <div className="relative h-full w-[min(288px,85vw)]">
            {sidebarContent}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 flex h-9 w-9 items-center justify-center bg-white/10 text-xl text-[#e7d1a9]"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Logout Confirmation Dialog */}
      {logoutOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md border border-[#c9a875]/40 bg-[#fbfaf7] p-7 text-[#211912] shadow-2xl"
          >
            <p className="text-[10px] font-semibold tracking-[0.22em] text-[#a18455]">
              END SESSION
            </p>
            <h2 className="mt-2 font-serif text-2xl">Sign out of Store Portal?</h2>
            <p className="mt-2 text-sm leading-6 text-[#6e6255]">
              Signed in as <strong>{admin?.name}</strong> ({admin?.user_id}). Your store session will be securely terminated.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutOpen(false)}
                className="border border-[#d8cfc1] px-4 py-2.5 text-xs font-medium text-[#514638]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="bg-[#17120e] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#e7d1a9]"
              >
                {loggingOut ? "SIGNING OUT..." : "SIGN OUT"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { StoreAdminProvider, useStoreAdmin } from "@/components/store-admin/StoreAdminContext";
import StoreAdminSidebar from "@/components/store-admin/StoreAdminSidebar";

const PUBLIC_PATHS = [
  "/store-admin/login",
  "/store-admin/forgot-user-id",
  "/store-admin/forgot-password",
];


function getBreadcrumbs(pathname: string): { label: string; href: string }[] {
  const segments = pathname.split("/").filter(Boolean);

  const crumbs: { label: string; href: string }[] = [
    { label: "Store Portal", href: "/store-admin/dashboard" },
  ];

  if (segments.length <= 1) return crumbs;

  const labels: Record<string, string> = {
    dashboard: "Dashboard",
    products: "Products",
    new: "Add Product",
    edit: "Edit Product",
    categories: "Categories",
    collections: "Collections",
    inventory: "Inventory",
    history: "Movement History",
    orders: "Orders",
    customers: "Customers",
    appointments: "Appointments",
    reports: "Reports",
    sales: "Sales Report",
    account: "My Account",
  };

  let acc = "/store-admin";

  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i];

    // Store Portal already points to the Dashboard.
    // Avoid adding the same Dashboard breadcrumb twice.
    if (seg === "dashboard" && i === 1) continue;

    acc += `/${seg}`;

    const label = labels[seg] || (/^\d+$/.test(seg) ? `#${seg}` : seg);

    crumbs.push({ label, href: acc });
  }

  return crumbs;
}


function StoreAdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { admin, store, loading } = useStoreAdmin();

  const isPublic = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (isPublic) {
    return <>{children}</>;
  }

  if (loading || !admin || !store) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f2ec] text-[#514638]">
        <p className="font-serif text-2xl tracking-[0.28em] text-[#241b14]">
          ELARVYN
        </p>
        <p className="mt-3 text-xs tracking-[0.22em] text-[#8d7d69]">
          VERIFYING STORE SESSION...
        </p>
      </div>
    );
  }

  const breadcrumbs = getBreadcrumbs(pathname);

  return (
    <div className="min-h-screen bg-[#f5f2ec] text-[#241b14]">
      <StoreAdminSidebar />

      <div className="min-h-screen pt-16 lg:pl-72 lg:pt-0">
        {/* TOP HEADER */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#e6ddd0] bg-[#fbfaf7]/95 px-5 py-3.5 backdrop-blur-md sm:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs">
            {breadcrumbs.map((crumb, idx) => (
              <span key={crumb.href} className="flex items-center gap-2">
                {idx > 0 && <span className="text-[#b8aa98]">/</span>}
                {idx === breadcrumbs.length - 1 ? (
                  <span className="font-medium text-[#241b14]">{crumb.label}</span>
                ) : (
                  <Link href={crumb.href} className="text-[#8a7c6b] hover:text-[#241b14]">
                    {crumb.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="border border-[#d8cbb5] bg-[#f6f1e7] px-3 py-1.5 text-xs font-medium text-[#4a3a26]">
              {store.name}
            </span>
            <Link
              href="/store-admin/account"
              className="hidden border border-[#e6ddd0] bg-white px-3 py-1.5 font-mono text-xs text-[#5d4f3f] hover:border-[#c9a875] sm:inline-block"
            >
              {admin.user_id}
            </Link>
          </div>
        </header>

        {admin.must_change_password && pathname !== "/store-admin/account" && (
          <div className="border-b border-amber-300 bg-amber-50 px-5 py-3 text-xs text-amber-900 sm:px-8">
            For security, please update your initial password.{" "}
            <Link
              href="/store-admin/account?tab=password"
              className="font-semibold underline"
            >
              Change Password →
            </Link>
          </div>
        )}

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

export default function StoreAdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <StoreAdminProvider>
      <StoreAdminShell>{children}</StoreAdminShell>
    </StoreAdminProvider>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AdminSidebar from "./AdminSidebar";

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();

  // Login page remains standalone.
  if (pathname === "/admin/login") return <>{children}</>;

  return (
    <div className="min-h-screen bg-[#f5f2ec]">
      <AdminSidebar />

      <main className="min-h-screen pt-16 lg:pl-72 lg:pt-0">
        {/* GLOBAL ADMIN HEADER */}
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-[#e8dfd0] bg-[#fbfaf7]/95 px-5 backdrop-blur-md sm:px-8">
          <div>
            <p className="text-[9px] font-semibold tracking-[0.24em] text-[#a18455]">
              ELARVYN ADMINISTRATION
            </p>
            <p className="mt-1 text-sm text-[#514638]">
              Fine Jewellery Management
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/quick-actions"
              className="group inline-flex items-center gap-2 bg-[#b58b48] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-white transition hover:bg-[#96713a]"
            >
              <span className="inline-block text-base transition-transform duration-500 group-hover:rotate-180">✦</span>
              <span>Quick Actions</span>
            </Link>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}

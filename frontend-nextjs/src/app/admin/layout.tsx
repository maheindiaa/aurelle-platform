"use client";

import { usePathname } from "next/navigation";
import AdminSidebar from "./AdminSidebar";

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();

  

  // Only login page uses its own standalone layout.
  if (pathname === "/admin/login") return <>{children}</>;

  return (
    <div className="min-h-screen bg-[#f5f2ec]">
      <AdminSidebar />
      <main className="min-h-screen pt-16 lg:pl-72 lg:pt-0">
        {children}
      </main>
    </div>
  );
}

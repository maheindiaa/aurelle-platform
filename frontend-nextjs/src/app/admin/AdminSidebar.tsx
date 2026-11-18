"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", href: "/admin", icon: "▦" },
    ],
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
    items: [
      { label: "Inventory", href: "/admin/inventory", icon: "▧" },
    ],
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

export default function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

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

      <div className="border-t border-[#c9a875]/15 px-7 py-5">
        <p className="font-serif text-sm italic text-[#c9a875]">
          Timeless by Design.
        </p>
        <p className="mt-1 text-[9px] tracking-[0.18em] text-[#817568]">
          ELARVYN ADMINISTRATION
        </p>
      </div>
    </aside>
  );

  return (
    <>
      <div className="fixed left-0 top-0 z-40 hidden h-screen lg:block">
        {sidebar}
      </div>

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

        <span className="text-xs tracking-widest text-[#9b8a75]">
          ADMIN
        </span>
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
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}

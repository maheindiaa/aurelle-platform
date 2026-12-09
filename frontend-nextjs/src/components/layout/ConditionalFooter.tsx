"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/Footer";

export default function ConditionalFooter() {
  const pathname = usePathname();

  const excludedPaths = [
    "/admin",
    "/store-admin",
    "/login",
    "/register",
    "/verify-account",
    "/checkout",
  ];

  const shouldHideFooter = excludedPaths.some(
    (path) =>
      pathname === path || pathname.startsWith(`${path}/`)
  );

  if (shouldHideFooter) return null;

  return <Footer />;
}
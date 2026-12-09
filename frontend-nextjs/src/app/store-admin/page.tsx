"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function StoreAdminIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/store-admin/dashboard");
  }, [router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center text-xs tracking-widest text-[#8d7d69]">
      REDIRECTING TO STORE DASHBOARD...
    </div>
  );
}

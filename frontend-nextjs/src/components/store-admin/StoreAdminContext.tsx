"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  STORE_ADMIN_API_BASE,
  type StoreAdminUser,
  type StoreInfo,
} from "@/lib/store-admin/api";

type StoreAdminContextValue = {
  admin: StoreAdminUser | null;
  store: StoreInfo | null;
  loading: boolean;
  refreshSession: () => Promise<void>;
};

const StoreAdminContext = createContext<StoreAdminContextValue>({
  admin: null,
  store: null,
  loading: true,
  refreshSession: async () => {},
});

export function useStoreAdmin() {
  return useContext(StoreAdminContext);
}

const PUBLIC_STORE_ADMIN_ROUTES = [
  "/store-admin/login",
  "/store-admin/forgot-user-id",
  "/store-admin/forgot-password",
];

export function StoreAdminProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isPublicRoute = PUBLIC_STORE_ADMIN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  const [admin, setAdmin] = useState<StoreAdminUser | null>(null);
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [loading, setLoading] = useState(!isPublicRoute);

  const refreshSession = useCallback(async () => {
    if (isPublicRoute) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/me`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        setAdmin(null);
        setStore(null);
        router.replace("/store-admin/login");
        return;
      }

      const data = await res.json();
      if (data?.status !== "success" || !data?.admin || !data?.store) {
        setAdmin(null);
        setStore(null);
        router.replace("/store-admin/login");
        return;
      }

      setAdmin(data.admin);
      setStore(data.store);
    } catch {
      setAdmin(null);
      setStore(null);
      router.replace("/store-admin/login");
    } finally {
      setLoading(false);
    }
  }, [isPublicRoute, router]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  return (
    <StoreAdminContext.Provider value={{ admin, store, loading, refreshSession }}>
      {children}
    </StoreAdminContext.Provider>
  );
}

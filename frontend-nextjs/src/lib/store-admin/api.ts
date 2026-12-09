export const STORE_ADMIN_API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

export type StoreAdminUser = {
  id: number;
  user_id: string;
  name: string;
  email: string;
  phone_country_code?: string | null;
  phone_number?: string | null;
  avatar?: string | null;
  status?: string;
  role: string;
  role_slug: string;
  store_id: number;
  must_change_password?: boolean;
  last_login_at?: string | null;
  password_changed_at?: string | null;
  permissions: string[];
};

export type StoreInfo = {
  id: number;
  name: string;
  slug: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  currency?: string;
  email?: string | null;
  phone?: string | null;
  status?: string;
};

export async function fetchStoreAdminCsrf(): Promise<string> {
  const res = await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || !data?.csrf?.hash) {
    throw new Error("Unable to initialize security token.");
  }

  return data.csrf.hash as string;
}

export async function storeAdminFetch<T = Record<string, unknown>>(
  path: string,
  options: RequestInit & { requireCsrf?: boolean; redirectOn401?: boolean } = {}
): Promise<T> {
  const {
    requireCsrf = false,
    redirectOn401 = true,
    headers,
    ...rest
  } = options;

  const finalHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(headers as Record<string, string> | undefined),
  };

  if (requireCsrf) {
    const csrfHash = await fetchStoreAdminCsrf();
    finalHeaders["X-CSRF-TOKEN"] = csrfHash;
  }

  if (rest.body && !(rest.body instanceof FormData) && !finalHeaders["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  const res = await fetch(`${STORE_ADMIN_API_BASE}${path}`, {
    ...rest,
    credentials: "include",
    cache: "no-store",
    headers: finalHeaders,
  });

  if (res.status === 401 && redirectOn401 && typeof window !== "undefined") {
    window.location.replace("/store-admin/login");
    throw new Error("Session expired. Please sign in again.");
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data?.status === "error") {
    const validationErrors = data?.errors
      ? Object.values(data.errors).join(" ")
      : "";
    throw new Error(data?.message || validationErrors || "Request failed.");
  }

  return data as T;
}

export function formatINR(amount: number | string | null | undefined): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function hasStorePermission(
  permissions: string[] | undefined,
  required: string
): boolean {
  if (!permissions || permissions.length === 0) return false;
  if (permissions.includes("*") || permissions.includes(required)) return true;
  const parts = required.split(".");
  if (parts.length >= 2 && permissions.includes(`${parts[0]}.${parts[1]}.*`)) {
    return true;
  }
  return false;
}

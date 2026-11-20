const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type ApiResponse = {
  status?: "success" | "error";
  message?: string;
  [key: string]: unknown;
};

async function getCsrfToken(): Promise<string> {
  const response = await fetch(`${API}/api/admin/csrf`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || !data?.csrf?.hash) {
    throw new Error(data?.message || "Unable to get security token.");
  }

  return data.csrf.hash;
}

export async function paymentApi<T extends ApiResponse = ApiResponse>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (method !== "GET" && method !== "HEAD") {
    headers.set("X-CSRF-TOKEN", await getCsrfToken());

    if (!(options.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data?.status === "error") {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }

  return data as T;
}

export async function paymentFile(path: string): Promise<string> {
  const response = await fetch(`${API}${path}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to load protected payment image.");
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

export { API };

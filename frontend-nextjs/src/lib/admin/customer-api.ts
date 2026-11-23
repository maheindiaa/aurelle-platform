const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

export type ApiResult = {
  success: boolean;
  message?: string;
  [key: string]: unknown;
};

async function customerRequest(
  endpoint: string,
  method: "GET" | "POST",
  body?: Record<string, unknown>
): Promise<ApiResult> {
  const response = await fetch(
    `${API_URL}/api/customer/${endpoint}`,
    {
      method,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    }
  );

  const data = await response.json().catch(() => ({
    success: false,
    message: "Invalid server response.",
  }));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

export const customerApi = {
  register: (data: Record<string, unknown>) =>
    customerRequest("register", "POST", data),

  verifyOtp: (data: Record<string, unknown>) =>
    customerRequest("verify-otp", "POST", data),

  resendOtp: (data: Record<string, unknown>) =>
    customerRequest("resend-otp", "POST", data),

  login: (data: Record<string, unknown>) =>
    customerRequest("login", "POST", data),

  me: () => customerRequest("me", "GET"),

  logout: () => customerRequest("logout", "POST", {}),
};

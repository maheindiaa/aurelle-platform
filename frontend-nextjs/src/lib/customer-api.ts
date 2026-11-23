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
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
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

  updateProfile: (data: Record<string, unknown>) =>
    customerRequest("profile/update", "POST", data),

  me: () => customerRequest("me", "GET"),

  logout: () => customerRequest("logout", "POST", {}),


  addresses: () => customerRequest("addresses", "GET"),

  addAddress: (data: Record<string, unknown>) =>
    customerRequest("addresses", "POST", data),

  updateAddress: (id: number, data: Record<string, unknown>) =>
    customerRequest(`addresses/${id}`, "PUT", data),

  deleteAddress: (id: number) =>
    customerRequest(`addresses/${id}`, "DELETE"),

  setDefaultAddress: (id: number) =>
    customerRequest(`addresses/${id}/default`, "PATCH"),


  changePassword: (data: Record<string, unknown>) =>
    customerRequest("change-password", "POST", data),

};

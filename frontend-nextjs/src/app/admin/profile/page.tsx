"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Admin = {
  id: number;
  name: string;
  email: string;
  phone_country_code: string | null;
  phone_number: string | null;
  avatar: string | null;
  status: string;
  store_id: number;
  role?: string;
  role_slug?: string;
};

type ApiResponse = {
  status?: string;
  success?: boolean;
  message?: string;
  admin?: Admin;
  csrf?: {
    name: string;
    hash: string;
  };
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

export default function AdminProfilePage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/me`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      const result: ApiResponse = await response.json();

      if (!response.ok || result.status !== "success" || !result.admin) {
        throw new Error(
          result.message || "Unable to load admin profile. Please login again."
        );
      }

      setAdmin(result.admin);
      setName(result.admin.name || "");
      setCountryCode(result.admin.phone_country_code || "+91");
      setPhone(result.admin.phone_number || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load profile."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (!/^\+[1-9][0-9]{0,3}$/.test(countryCode)) {
      setError("Please enter a valid country code.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSaving(true);

    try {
      // Get fresh CSRF token
      const csrfResponse = await fetch(`${API_URL}/api/admin/csrf`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!csrfResponse.ok) {
        throw new Error("Unable to get security token.");
      }

      const csrfResult: ApiResponse = await csrfResponse.json();
      const token = csrfResult.csrf;

      if (!token?.hash) {
        throw new Error("Security token is missing.");
      }

      // Update profile
      const response = await fetch(
        `${API_URL}/api/admin/profile/update`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": token.hash,
          },
          body: JSON.stringify({
            name: name.trim(),
            phone_country_code: countryCode,
            phone_number: phone,
          }),
        }
      );

      const result: ApiResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update profile.");
      }

      if (result.admin) {
        setAdmin((current) => ({
          ...(current || result.admin!),
          ...result.admin!,
        }));
        setName(result.admin.name || "");
        setCountryCode(result.admin.phone_country_code || "+91");
        setPhone(result.admin.phone_number || "");
      }

      setMessage(result.message || "Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Profile update failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const initials = (name || "A")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f5f2ec]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-[#d8c39d] border-t-[#6e5330]" />
          <p className="mt-4 text-sm text-[#82776a]">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  if (error && !admin) {
    return (
      <div className="min-h-screen bg-[#f5f2ec] p-6 lg:p-10">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-white p-8">
          <p className="font-medium text-red-700">{error}</p>
          <button
            onClick={() => router.replace("/admin/login")}
            className="mt-5 rounded-lg bg-[#211a14] px-5 py-3 text-sm text-white hover:bg-[#493726]"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f2ec] px-4 py-7 sm:px-7 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-5xl">

        {/* PAGE HEADER */}
        <div className="mb-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#a18455]">
            ELARVYN · ADMINISTRATION
          </p>

          <h1 className="mt-3 font-serif text-3xl text-[#211a14] sm:text-4xl">
            My Profile
          </h1>

          <p className="mt-2 text-sm text-[#82776a]">
            Manage your personal information and administrator details.
          </p>
        </div>

        {/* PROFILE OVERVIEW */}
        <div className="overflow-hidden rounded-2xl border border-[#e8dfd0] bg-white shadow-[0_8px_35px_rgba(40,30,20,0.04)]">
          <div className="h-2 bg-gradient-to-r from-[#b69763] via-[#ead9b6] to-[#b69763]" />

          <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[#ddc99f] bg-[#f5efe3] font-serif text-2xl text-[#725a37]">
              {initials || "A"}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a18455]">
                Administrator account
              </p>

              <h2 className="mt-1 truncate font-serif text-2xl text-[#211a14]">
                {admin?.name}
              </h2>

              <p className="mt-1 text-sm text-[#82776a]">
                {admin?.email}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700">
                {admin?.status || "Active"}
              </span>
              <span className="rounded-full border border-[#e8dfd0] bg-[#faf8f4] px-3 py-1.5 text-xs text-[#725a37]">
                ID: #{admin?.id}
              </span>
            </div>
          </div>
        </div>

        {/* PROFILE FORM */}
        <form onSubmit={handleSave} className="mt-6">
          <div className="rounded-2xl border border-[#e8dfd0] bg-white p-6 shadow-[0_8px_35px_rgba(40,30,20,0.04)] sm:p-8">

            <div className="mb-7 border-b border-[#eee8de] pb-5">
              <h2 className="font-serif text-xl text-[#211a14]">
                Personal Information
              </h2>
              <p className="mt-1 text-sm text-[#918679]">
                Update your name and contact information.
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {message && (
              <div className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {message}
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">

              {/* NAME */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#695c4d]">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-[#e5ddd0] bg-[#fdfcf9] px-4 py-3.5 text-sm text-[#211a14] outline-none transition focus:border-[#ae9160] focus:ring-2 focus:ring-[#ae9160]/10"
                />
              </div>

              {/* EMAIL */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#695c4d]">
                  Email Address
                </label>
                <input
                  type="email"
                  value={admin?.email || ""}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-[#e5ddd0] bg-[#f3f0eb] px-4 py-3.5 text-sm text-[#81776d] outline-none"
                />
                <p className="mt-2 text-xs text-[#a09385]">
                  Email changes require OTP verification.
                </p>
              </div>

              {/* COUNTRY CODE */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#695c4d]">
                  Country Code *
                </label>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full rounded-xl border border-[#e5ddd0] bg-[#fdfcf9] px-4 py-3.5 text-sm text-[#211a14] outline-none focus:border-[#ae9160] focus:ring-2 focus:ring-[#ae9160]/10"
                >
                  <option value="+91">India (+91)</option>
                  <option value="+1">USA / Canada (+1)</option>
                  <option value="+44">United Kingdom (+44)</option>
                  <option value="+971">UAE (+971)</option>
                  <option value="+61">Australia (+61)</option>
                  <option value="+65">Singapore (+65)</option>
                </select>
              </div>

              {/* PHONE */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#695c4d]">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  required
                  maxLength={10}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full rounded-xl border border-[#e5ddd0] bg-[#fdfcf9] px-4 py-3.5 text-sm text-[#211a14] outline-none transition focus:border-[#ae9160] focus:ring-2 focus:ring-[#ae9160]/10"
                />
              </div>

            </div>

            {/* ACCOUNT DETAILS */}
            <div className="mt-8 rounded-xl border border-[#eee8de] bg-[#faf8f4] p-5">
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a18455]">
                Account Information
              </h3>

              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[#998d80]">Admin ID</p>
                  <p className="mt-1 font-medium text-[#30271e]">
                    #{admin?.id}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#998d80]">Store ID</p>
                  <p className="mt-1 font-medium text-[#30271e]">
                    #{admin?.store_id}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#998d80]">Account Status</p>
                  <p className="mt-1 font-medium capitalize text-green-700">
                    {admin?.status}
                  </p>
                </div>
              </div>
            </div>

            {/* SAVE BUTTON */}
            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#eee8de] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#998d80]">
                * Required fields
              </p>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#211a14] px-8 py-3.5 text-sm font-medium tracking-wide text-[#f3e6cb] shadow-sm transition hover:bg-[#493726] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving Changes..." : "Save Profile"}
              </button>
            </div>

          </div>
        </form>

        <p className="mt-6 text-center text-[10px] tracking-[0.18em] text-[#a69a8c]">
          ELARVYN · TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </p>

      </div>
    </div>
  );
}

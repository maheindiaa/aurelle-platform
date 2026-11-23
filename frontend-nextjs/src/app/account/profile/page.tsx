"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { customerApi, type ApiResult } from "@/lib/customer-api";
import AccountPageLayout from "@/app/account/AccountPageLayout";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  country_code: string;
};

export default function ProfilePage() {
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      const result: ApiResult = await customerApi.me();

      if (!result.success) {
        throw new Error("Session expired.");
      }

      const data = (
        result.customer ?? result.data ?? result
      ) as Record<string, unknown>;

      const profile: Customer = {
        id: String(data.id ?? ""),
        name: String(data.name ?? ""),
        email: String(data.email ?? ""),
        phone: String(data.phone ?? ""),
        country_code: String(data.country_code ?? "+91"),
      };

      setCustomer(profile);
      setName(profile.name);
    } catch {
      router.replace("/login?redirect=/account/profile");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setMessage("");
    setError("");

    const cleanName = name.trim();

    if (cleanName.length < 2 || cleanName.length > 150) {
      setError("Name must contain 2 to 150 characters.");
      return;
    }

    try {
      setSaving(true);

      const result = await customerApi.updateProfile({
        name: cleanName,
      });

      if (!result.success) {
        throw new Error(
          result.message || "Unable to update profile."
        );
      }

      const data = result.customer as
        | Record<string, unknown>
        | undefined;

      const updatedName = String(data?.name ?? cleanName);

      if (customer) {
        setCustomer({
          ...customer,
          name: updatedName,
        });
      }

      setName(updatedName);

      setMessage(
        result.message || "Profile updated successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AccountPageLayout
        title="My Profile"
        subtitle="Manage your personal information."
      >
        <div className="border border-[#e5ded2] bg-white p-6 shadow-sm sm:p-9">
          <div className="animate-pulse">
            <div className="h-7 w-56 bg-stone-200" />
            <div className="mt-3 h-4 w-72 max-w-full bg-stone-100" />

            <div className="mt-9 h-3 w-28 bg-stone-200" />
            <div className="mt-3 h-12 w-full bg-stone-100" />

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="h-20 bg-stone-100" />
              <div className="h-20 bg-stone-100" />
            </div>

            <div className="mt-8 h-12 w-40 bg-stone-200" />
          </div>
        </div>
      </AccountPageLayout>
    );
  }

  if (!customer) {
    return null;
  }

  return (
    <AccountPageLayout
      title="My Profile"
      subtitle="Manage your personal information."
    >
      <section className="border border-[#e5ded2] bg-white p-6 shadow-sm sm:p-9 lg:p-10">
        <div className="border-b border-[#eee7dc] pb-6">
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#a17d4b]">
            PERSONAL DETAILS
          </p>

          <h2 className="mt-3 font-serif text-2xl text-[#211b16] sm:text-3xl">
            Personal Information
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#70665b]">
            Keep your personal information up to date.
            Email and mobile number changes require separate verification.
          </p>
        </div>

        <form onSubmit={handleSave} className="mt-8 space-y-8">
          {/* Full Name */}
          <div>
            <label
              htmlFor="profile-name"
              className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#70665b]"
            >
              Full Name
            </label>

            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={150}
              required
              autoComplete="name"
              placeholder="Enter your full name"
              className="w-full border border-[#ded7cb] bg-[#fdfcf9] px-4 py-3.5 text-sm text-[#302820] outline-none transition placeholder:text-[#aaa095] focus:border-[#a17d4b] focus:ring-1 focus:ring-[#a17d4b]/20"
            />

            <p className="mt-2 text-xs text-[#938879]">
              Your name should contain 2 to 150 characters.
            </p>
          </div>

          {/* Email and Mobile */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="border border-[#eee7dc] bg-[#faf8f4] p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#81776b]">
                Email Address
              </p>

              <p className="mt-3 break-all text-sm font-medium text-[#302820]">
                {customer.email || "Not provided"}
              </p>

              <p className="mt-3 text-xs leading-5 text-[#a17d4b]">
                Changes require OTP verification.
              </p>
            </div>

            <div className="border border-[#eee7dc] bg-[#faf8f4] p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#81776b]">
                Mobile Number
              </p>

              <p className="mt-3 text-sm font-medium text-[#302820]">
                {customer.phone
                  ? `${customer.country_code} ${customer.phone}`
                  : "Not provided"}
              </p>

              <p className="mt-3 text-xs leading-5 text-[#a17d4b]">
                Changes require OTP verification.
              </p>
            </div>
          </div>

          {/* Success Message */}
          {message && (
            <p
              role="status"
              className="border border-green-200 bg-green-50 p-4 text-sm text-green-800"
            >
              {message}
            </p>
          )}

          {/* Error Message */}
          {error && (
            <p
              role="alert"
              className="border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {/* Save Button */}
          <div className="flex flex-col gap-4 border-t border-[#eee7dc] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-[#938879]">
              Your profile information is securely managed by ELARVYN.
            </p>

            <button
              type="submit"
              disabled={saving || name.trim() === customer.name}
              className="w-full bg-[#211b16] px-8 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f3e8d5] transition duration-300 hover:bg-[#a17d4b] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {saving ? "SAVING..." : "SAVE CHANGES"}
            </button>
          </div>
        </form>
      </section>

      <p className="mt-7 text-center text-[10px] uppercase tracking-[0.2em] text-[#938879]">
        ELARVYN · TIMELESS BY DESIGN. ETERNAL BY NATURE.
      </p>
    </AccountPageLayout>
  );
}

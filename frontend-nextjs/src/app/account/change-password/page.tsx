"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { customerApi } from "@/lib/customer-api";
import AccountPageLayout from "@/app/account/AccountPageLayout";

export default function ChangePasswordPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (form.new_password !== form.confirm_password) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (form.new_password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const result = await customerApi.changePassword(form);

      if (!result.success) {
        throw new Error(result.message || "Unable to change password.");
      }

      setMessage(
        typeof result.message === "string"
          ? result.message
          : "Password changed successfully."
      );

      setForm({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (err) {
      const text =
        err instanceof Error ? err.message : "Something went wrong.";

      setError(text);

      if (text.toLowerCase().includes("login")) {
        router.push("/login?redirect=/account/change-password");
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    {
      name: "current_password",
      label: "Current password",
      placeholder: "Enter your current password",
    },
    {
      name: "new_password",
      label: "New password",
      placeholder: "Create a new password",
    },
    {
      name: "confirm_password",
      label: "Confirm new password",
      placeholder: "Enter your new password again",
    },
  ] as const;

  return (
    <AccountPageLayout
      title="Change Password"
      subtitle="Keep your ELARVYN account secure with a strong, unique password."
    >
      <div className="mx-auto max-w-2xl">
        <section className="border border-[#e5ded2] bg-white p-6 shadow-sm sm:p-10">

          <div className="border-b border-[#eee7dc] pb-6">
            <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#a17d4b]">
              ACCOUNT SECURITY
            </p>

            <h2 className="mt-3 font-serif text-2xl text-[#211b16] sm:text-3xl">
              Password & Security
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#70665b]">
              Update your password regularly to help keep your ELARVYN account secure.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">

            {fields.map((field) => (
              <div key={field.name}>
                <label
                  htmlFor={field.name}
                  className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#70665b]"
                >
                  {field.label}
                </label>

                <input
                  id={field.name}
                  name={field.name}
                  type={show ? "text" : "password"}
                  value={form[field.name]}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  autoComplete={
                    field.name === "current_password"
                      ? "current-password"
                      : "new-password"
                  }
                  required
                  maxLength={72}
                  className="w-full border border-[#ded7cb] bg-[#fdfcf9] px-4 py-3.5 text-sm text-[#302820] outline-none transition placeholder:text-[#aaa095] focus:border-[#a17d4b] focus:ring-1 focus:ring-[#a17d4b]/20"
                />
              </div>
            ))}

            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#70665b]">
              <input
                type="checkbox"
                checked={show}
                onChange={(e) => setShow(e.target.checked)}
                className="accent-[#a17d4b]"
              />
              Show passwords
            </label>

            <div className="border border-[#eee7dc] bg-[#faf8f4] p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#302820]">
                Password Requirements
              </p>

              <ul className="mt-4 space-y-3 text-xs leading-5 text-[#70665b]">
                <li>• Minimum 8 characters</li>
                <li>• At least one uppercase letter (A–Z)</li>
                <li>• At least one lowercase letter (a–z)</li>
                <li>• At least one number (0–9)</li>
              </ul>
            </div>

            {error && (
              <p
                role="alert"
                className="border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="border border-green-200 bg-green-50 p-4 text-sm text-green-800"
              >
                {message}
              </p>
            )}

            <div className="border-t border-[#eee7dc] pt-6">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#211b16] px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f3e8d5] transition duration-300 hover:bg-[#a17d4b] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "UPDATING PASSWORD..." : "UPDATE PASSWORD"}
              </button>
            </div>

          </form>
        </section>

        <p className="mt-7 text-center text-[10px] uppercase tracking-[0.2em] text-[#938879]">
          ELARVYN · TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </p>
      </div>
    </AccountPageLayout>
  );
}

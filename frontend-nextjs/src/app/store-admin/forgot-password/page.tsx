"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { fetchStoreAdminCsrf, STORE_ADMIN_API_BASE } from "@/lib/store-admin/api";

export default function ForgotPasswordPage() {
  const [mode, setMode] = useState<"request" | "reset">("request");

  // Request step
  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [storeName, setStoreName] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  // Reset step
  const [resetRef, setResetRef] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetDone, setResetDone] = useState(false);

  async function handleRequest(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const csrf = await fetchStoreAdminCsrf();
      const res = await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/forgot-password`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({
          user_id: userId.trim().toUpperCase(),
          name: name.trim(),
          contact: contact.trim(),
          store_name: storeName.trim(),
          verification_note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to submit password recovery request.");
      }
      setSubmittedRef(data.request_reference || "");
      setResetRef(data.request_reference || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const csrf = await fetchStoreAdminCsrf();
      const res = await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/reset-password`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({
          request_reference: resetRef.trim().toUpperCase(),
          reset_token: resetToken.trim().toUpperCase(),
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to reset password.");
      }
      setResetDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#120e0b] px-5 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <p className="font-serif text-3xl tracking-[0.28em] text-[#e7d1a9]">ELARVYN</p>
          <p className="mt-2 text-[10px] tracking-[0.34em] text-[#b79a6b]">
            FINE JEWELLERY HOUSE
          </p>
        </div>

        <div className="border border-[#c9a875]/30 bg-[#19130f] p-8 shadow-2xl sm:p-10">
          <p className="text-[10px] font-semibold tracking-[0.25em] text-[#c9a875]">
            ACCOUNT RECOVERY · PASSWORD RESET
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#fbf7ef]">Forgot Password?</h1>
          <p className="mt-2 text-xs leading-5 text-[#afa393]">
            Contact Master Admin through this verified recovery workflow. After identity verification, Master Admin issues a one-time reset token.
          </p>

          <div className="mt-6 grid grid-cols-2 border border-[#5d4d37] text-xs">
            <button
              type="button"
              onClick={() => {
                setMode("request");
                setError("");
              }}
              className={`py-2.5 font-semibold tracking-wider transition ${
                mode === "request"
                  ? "bg-[#c9a875] text-[#17120e]"
                  : "bg-transparent text-[#cfc3b2]"
              }`}
            >
              1. Request Reset
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("reset");
                setError("");
              }}
              className={`py-2.5 font-semibold tracking-wider transition ${
                mode === "reset"
                  ? "bg-[#c9a875] text-[#17120e]"
                  : "bg-transparent text-[#cfc3b2]"
              }`}
            >
              2. Set New Password
            </button>
          </div>

          {error && (
            <div className="mt-5 border border-red-400/40 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200">
              {error}
            </div>
          )}

          {mode === "request" ? (
            submittedRef ? (
              <div className="mt-6 border border-[#c9a875]/40 bg-[#120e0b] p-5">
                <p className="text-xs font-semibold tracking-wider text-[#e7d1a9]">
                  PASSWORD RECOVERY REQUEST SENT
                </p>
                <p className="mt-2 text-xs leading-5 text-[#d5c7b2]">
                  Your request has been submitted to the Master Admin. Once approved, enter your reference and one-time reset token to set a new password:
                </p>
                <p className="mt-3 border border-[#c9a875]/30 bg-[#19130f] px-3 py-2 font-mono text-sm text-[#e7d1a9]">
                  {submittedRef}
                </p>
                <button
                  type="button"
                  onClick={() => setMode("reset")}
                  className="mt-4 w-full bg-[#c9a875] py-3 text-xs font-semibold tracking-widest text-[#17120e]"
                >
                  I HAVE MY RESET TOKEN
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequest} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs text-[#dfd1ba]">Store Admin User ID *</label>
                  <input
                    required
                    value={userId}
                    onChange={(e) => setUserId(e.target.value.toUpperCase())}
                    placeholder="e.g. ELV-MUM-001"
                    className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-[#c9a875]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#dfd1ba]">Registered Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your registered name"
                    className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#c9a875]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#dfd1ba]">Registered Email or Mobile *</label>
                  <input
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="manager@elarvyn.com or 10-digit mobile"
                    className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#c9a875]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#dfd1ba]">Assigned Store</label>
                  <input
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Optional store name"
                    className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#c9a875]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#dfd1ba]">Reason / Verification Details</label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional context for Master Admin review"
                    className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#c9a875]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#c9a875] py-3 text-xs font-semibold tracking-[0.2em] text-[#17120e] hover:bg-[#dec08f] disabled:opacity-50"
                >
                  {submitting ? "SUBMITTING..." : "REQUEST MASTER ADMIN RESET"}
                </button>
              </form>
            )
          ) : resetDone ? (
            <div className="mt-6 border border-[#c9a875]/40 bg-[#120e0b] p-5">
              <p className="text-xs font-semibold tracking-wider text-[#e7d1a9]">
                PASSWORD RESET COMPLETE
              </p>
              <p className="mt-2 text-xs leading-5 text-[#d5c7b2]">
                Your password has been securely updated. You may now sign in with your User ID and new password.
              </p>
              <Link
                href="/store-admin/login"
                className="mt-5 block w-full bg-[#c9a875] py-3 text-center text-xs font-semibold tracking-widest text-[#17120e]"
              >
                RETURN TO SIGN IN
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs text-[#dfd1ba]">Request Reference *</label>
                <input
                  required
                  value={resetRef}
                  onChange={(e) => setResetRef(e.target.value.toUpperCase())}
                  placeholder="REC-PWD-YYYYMMDD-XXXXXX"
                  className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-[#c9a875]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#dfd1ba]">One-Time Reset Token *</label>
                <input
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value.toUpperCase())}
                  placeholder="Token issued by Master Admin"
                  className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-[#c9a875]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#dfd1ba]">
                  New Password * (Min 10 chars, Aa1)
                </label>
                <input
                  required
                  type="password"
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#c9a875]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#dfd1ba]">Confirm New Password *</label>
                <input
                  required
                  type="password"
                  minLength={10}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#c9a875]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#c9a875] py-3 text-xs font-semibold tracking-[0.2em] text-[#17120e] hover:bg-[#dec08f] disabled:opacity-50"
              >
                {submitting ? "UPDATING..." : "RESET PASSWORD"}
              </button>
            </form>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-[#c9a875]/15 pt-4 text-xs">
            <Link href="/store-admin/login" className="text-[#c9a875] hover:underline">
              ← Back to Sign In
            </Link>
            <Link href="/store-admin/forgot-user-id" className="text-[#c9a875] hover:underline">
              Forgot User ID?
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { fetchStoreAdminCsrf, STORE_ADMIN_API_BASE } from "@/lib/store-admin/api";

export default function ForgotUserIdPage() {
  const [mode, setMode] = useState<"request" | "claim">("request");

  // Request form
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [storeName, setStoreName] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  // Claim form
  const [claimRef, setClaimRef] = useState("");
  const [claimToken, setClaimToken] = useState("");
  const [revealedUserId, setRevealedUserId] = useState("");
  const [revealedStore, setRevealedStore] = useState("");

  async function handleRequest(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const csrf = await fetchStoreAdminCsrf();
      const res = await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/forgot-user-id`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({
          name: name.trim(),
          contact: contact.trim(),
          store_name: storeName.trim(),
          verification_note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to submit request.");
      }
      setSubmittedRef(data.request_reference || "");
      setClaimRef(data.request_reference || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClaim(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const csrf = await fetchStoreAdminCsrf();
      const res = await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/claim-user-id`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({
          request_reference: claimRef.trim().toUpperCase(),
          claim_token: claimToken.trim().toUpperCase(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to verify claim token.");
      }
      setRevealedUserId(data.user_id);
      setRevealedStore(data.store_name || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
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
            ACCOUNT RECOVERY · USER ID
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#fbf7ef]">Forgot User ID?</h1>
          <p className="mt-2 text-xs leading-5 text-[#afa393]">
            Submit your details for Master Admin verification. Once approved, use your one-time verification token to retrieve your User ID.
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
              1. Request Recovery
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("claim");
                setError("");
              }}
              className={`py-2.5 font-semibold tracking-wider transition ${
                mode === "claim"
                  ? "bg-[#c9a875] text-[#17120e]"
                  : "bg-transparent text-[#cfc3b2]"
              }`}
            >
              2. Retrieve User ID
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
                  REQUEST SUBMITTED
                </p>
                <p className="mt-2 text-xs leading-5 text-[#d5c7b2]">
                  Your User ID recovery request has been queued for Master Admin verification. Keep your reference number for retrieval once approved:
                </p>
                <p className="mt-3 border border-[#c9a875]/30 bg-[#19130f] px-3 py-2 font-mono text-sm text-[#e7d1a9]">
                  {submittedRef}
                </p>
                <button
                  type="button"
                  onClick={() => setMode("claim")}
                  className="mt-4 w-full bg-[#c9a875] py-3 text-xs font-semibold tracking-widest text-[#17120e]"
                >
                  PROCEED WITH VERIFICATION TOKEN
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequest} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs text-[#dfd1ba]">Registered Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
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
                  <label className="mb-1.5 block text-xs text-[#dfd1ba]">Assigned Store / Boutique *</label>
                  <input
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. ELARVYN Mumbai Flagship"
                    className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#c9a875]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#dfd1ba]">Additional Verification Note</label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional details for Master Admin verification"
                    className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#c9a875]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#c9a875] py-3 text-xs font-semibold tracking-[0.2em] text-[#17120e] hover:bg-[#dec08f] disabled:opacity-50"
                >
                  {submitting ? "SUBMITTING..." : "SUBMIT TO MASTER ADMIN"}
                </button>
              </form>
            )
          ) : revealedUserId ? (
            <div className="mt-6 border border-[#c9a875]/40 bg-[#120e0b] p-5">
              <p className="text-xs font-semibold tracking-wider text-[#e7d1a9]">
                VERIFIED STORE ADMIN USER ID
              </p>
              <p className="mt-2 font-mono text-2xl text-white">{revealedUserId}</p>
              {revealedStore && (
                <p className="mt-1 text-xs text-[#b7aa97]">Assigned Store: {revealedStore}</p>
              )}
              <Link
                href="/store-admin/login"
                className="mt-5 block w-full bg-[#c9a875] py-3 text-center text-xs font-semibold tracking-widest text-[#17120e]"
              >
                SIGN IN NOW
              </Link>
            </div>
          ) : (
            <form onSubmit={handleClaim} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs text-[#dfd1ba]">Request Reference *</label>
                <input
                  required
                  value={claimRef}
                  onChange={(e) => setClaimRef(e.target.value.toUpperCase())}
                  placeholder="REC-UID-YYYYMMDD-XXXXXX"
                  className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-[#c9a875]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#dfd1ba]">
                  One-Time Verification Token *
                </label>
                <input
                  required
                  value={claimToken}
                  onChange={(e) => setClaimToken(e.target.value.toUpperCase())}
                  placeholder="Provided by Master Admin after approval"
                  className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-[#c9a875]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#c9a875] py-3 text-xs font-semibold tracking-[0.2em] text-[#17120e] hover:bg-[#dec08f] disabled:opacity-50"
              >
                {submitting ? "VERIFYING..." : "VERIFY & RETRIEVE USER ID"}
              </button>
            </form>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-[#c9a875]/15 pt-4 text-xs">
            <Link href="/store-admin/login" className="text-[#c9a875] hover:underline">
              ← Back to Sign In
            </Link>
            <Link href="/store-admin/forgot-password" className="text-[#c9a875] hover:underline">
              Forgot Password?
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

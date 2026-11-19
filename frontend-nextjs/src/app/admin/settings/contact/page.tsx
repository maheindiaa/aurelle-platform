"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

type Admin = {
  name: string;
  email: string;
  phone_country_code: string | null;
  phone_number: string | null;
};

type ApiResult = {
  success?: boolean;
  status?: string;
  message?: string;
  csrf?: {
    name: string;
    hash: string;
  };
};

export default function ContactSecurityPage() {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentOtp, setCurrentOtp] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newOtp, setNewOtp] = useState("");

  const [showCurrentOtp, setShowCurrentOtp] = useState(false);
  const [showNewOtp, setShowNewOtp] = useState(false);

  const [currentSent, setCurrentSent] = useState(false);
  const [currentVerified, setCurrentVerified] = useState(false);
  const [newSent, setNewSent] = useState(false);

  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [emailError, setEmailError] = useState("");

  useEffect(() => {
    async function loadAdmin() {
      try {
        const response = await fetch(`${API_URL}/api/admin/me`, {
          credentials: "include",
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || result.status !== "success" || !result.admin) {
          throw new Error(result.message || "Unable to load account details.");
        }

        setAdmin(result.admin);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load account.");
      } finally {
        setLoading(false);
      }
    }

    loadAdmin();
  }, []);

  // Obtain a fresh CSRF token before each POST request.
  async function postApi(path: string, body: Record<string, string> = {}) {
    const csrfResponse = await fetch(`${API_URL}/api/admin/csrf`, {
      credentials: "include",
      cache: "no-store",
    });

    const csrfResult: ApiResult = await csrfResponse.json();

    if (!csrfResponse.ok || !csrfResult.csrf?.hash) {
      throw new Error("Unable to obtain security token. Check CSRF endpoint.");
    }

    const response = await fetch(`${API_URL}/api/admin/${path}`, {
      method: "POST",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-CSRF-TOKEN": csrfResult.csrf.hash,
      },
      body: JSON.stringify(body),
    });

    const result: ApiResult = await response.json();

    if (
        !response.ok ||
        (result.status !== "success" && result.success !== true)
    ) {
        throw new Error(result.message || "Request failed.");
    }

    return result;
  }

  async function sendCurrentOtp() {
    setEmailError("");
    setSuccessMessage("");
    setSending(true);

    try {
      const result = await postApi("contact/email/current/send");
      setCurrentSent(true);
      setCurrentOtp("");
      setSuccessMessage(result.message || "OTP request successful. Check your email.");
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : "Unable to send OTP.");
    } finally {
      setSending(false);
    }
  }

  async function verifyCurrentOtp() {
    setEmailError("");
    setSuccessMessage("");

    if (!/^[0-9]{6}$/.test(currentOtp)) {
      setEmailError("Enter the valid 6-digit OTP.");
      return;
    }

    setVerifying(true);

    try {
      const result = await postApi("contact/email/current/verify", {
        otp: currentOtp,
      });

      setCurrentVerified(true);
      setSuccessMessage(result.message || "Current email verified successfully.");
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setVerifying(false);
    }
  }

  async function sendNewOtp() {
    setEmailError("");
    setSuccessMessage("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      setEmailError("Enter a valid new email address.");
      return;
    }

    setSending(true);

    try {
      const result = await postApi("contact/email/new/send", {
        new_email: newEmail.trim(),
      });

      setNewSent(true);
      setNewOtp("");
      setSuccessMessage(result.message || "New email OTP request successful.");
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : "Unable to send OTP.");
    } finally {
      setSending(false);
    }
  }

  async function verifyNewOtp() {
    setEmailError("");
    setSuccessMessage("");

    if (!/^[0-9]{6}$/.test(newOtp)) {
      setEmailError("Enter the valid 6-digit OTP.");
      return;
    }

    setVerifying(true);

    try {
      const result = await postApi("contact/email/new/verify", {
        otp: newOtp,
      });

      setAdmin((previous) =>
        previous ? { ...previous, email: newEmail.trim() } : previous
      );

      setCurrentOtp("");
      setNewOtp("");
      setNewEmail("");
      setCurrentSent(false);
      setCurrentVerified(false);
      setNewSent(false);

      setSuccessMessage(result.message || "Email address updated successfully.");
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : "Email update failed.");
    } finally {
      setVerifying(false);
    }
  }

  const otpInputClass =
    "min-w-0 flex-1 rounded-xl border border-[#e5ddd0] bg-white px-4 py-3 text-sm tracking-[0.2em] text-[#211a14] outline-none focus:border-[#ae9160] focus:ring-2 focus:ring-[#ae9160]/10";

  const buttonClass =
    "rounded-xl bg-[#211a14] px-5 py-3 text-xs font-medium text-[#f3e6cb] transition hover:bg-[#493726] disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="min-h-screen bg-[#f5f2ec] px-4 py-7 sm:px-7 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-5xl">

        {/* BREADCRUMB */}
        <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#887b6d]">
          <Link href="/admin" className="hover:text-[#a18455]">Dashboard</Link>
          <span>/</span>
          <Link href="/admin/settings" className="hover:text-[#a18455]">Settings</Link>
          <span>/</span>
          <span className="font-semibold text-[#725a37]">Contact & Security</span>
        </nav>

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#a18455]">
              ELARVYN · ACCOUNT SECURITY
            </p>
            <h1 className="mt-3 font-serif text-3xl text-[#211a14] sm:text-4xl">
              Contact & Security
            </h1>
            <p className="mt-2 text-sm text-[#82776a]">
              Manage your registered email and mobile number securely.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href="/admin/profile"
              className="rounded-lg border border-[#dcd1c1] bg-white px-4 py-2.5 text-xs font-medium text-[#493b2d] hover:border-[#ae9160]">
              ← Back to Profile
            </Link>
            <Link href="/admin"
              className="rounded-md bg-[#211912] px-4 py-2 text-xs font-medium !text-white hover:bg-[#9b7548] transition">
              Dashboard →
            </Link>
          </div>
        </div>

        {/* REGISTERED DETAILS */}
        <div className="mt-8 rounded-2xl border border-[#e8dfd0] bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-serif text-xl text-[#211a14]">Registered Contact Details</h2>
          <p className="mt-1 text-sm text-[#918679]">Your current registered contact information.</p>

          {loading ? (
            <p className="mt-6 text-sm text-[#82776a]">Loading account details...</p>
          ) : error ? (
            <p className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-[#eee8de] bg-[#faf8f4] p-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#a18455]">Registered Email</p>
                <p className="mt-3 break-all text-sm font-medium text-[#30271e]">{admin?.email || "Not available"}</p>
              </div>
              <div className="rounded-xl border border-[#eee8de] bg-[#faf8f4] p-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#a18455]">Registered Mobile</p>
                <p className="mt-3 text-sm font-medium text-[#30271e]">
                  {admin?.phone_number
                    ? `${admin.phone_country_code || ""} ${admin.phone_number}`
                    : "Not registered yet"}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* EMAIL CHANGE */}
        <div className="mt-6 rounded-2xl border border-[#e8dfd0] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f5efe3] text-xl text-[#a18455]">✉</div>
            <div>
              <h2 className="font-serif text-xl text-[#211a14]">Change Email Address</h2>
              <p className="mt-1 text-sm text-[#82776a]">
                Verify your current email first, then verify your new email.
              </p>
            </div>
          </div>

          {emailError && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{emailError}</div>
          )}
          {successMessage && (
            <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{successMessage}</div>
          )}

          {/* CURRENT EMAIL */}
          <div className="mt-6 rounded-xl border border-[#eee8de] bg-[#faf8f4] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#a18455]">Step 1 · Verify Current Email</p>
            <p className="mt-3 break-all text-sm font-medium text-[#30271e]">{admin?.email || "Loading..."}</p>

            {!currentVerified ? (
              <>
                <button type="button" onClick={sendCurrentOtp} disabled={sending || loading}
                  className={`${buttonClass} mt-4`}>
                  {sending ? "Please wait..." : currentSent ? "Resend Current Email OTP" : "Send OTP"}
                </button>

                {currentSent && (
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <input
                        type={showCurrentOtp ? "text" : "password"}
                        inputMode="numeric"
                        maxLength={6}
                        value={currentOtp}
                        onChange={(e) => setCurrentOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                        className={otpInputClass}
                      />
                      <button type="button" onClick={() => setShowCurrentOtp(!showCurrentOtp)}
                        aria-label={showCurrentOtp ? "Hide OTP" : "Show OTP"}
                        className="rounded-lg border border-[#e5ddd0] bg-white p-3 text-[#725a37]">
                        {showCurrentOtp ? "Hide" : "Show"}
                      </button>
                    </div>
                    <button type="button" onClick={verifyCurrentOtp} disabled={verifying}
                      className={buttonClass}>
                      {verifying ? "Verifying..." : "Verify OTP"}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="mt-4 text-sm font-medium text-green-700">✓ Current email verified</p>
            )}
          </div>

          {/* NEW EMAIL */}
          {currentVerified && (
            <div className="mt-5 rounded-xl border border-[#d9c9aa] bg-[#fffdf9] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#a18455]">Step 2 · Verify New Email</p>

              <input
                type="email"
                value={newEmail}
                onChange={(e) => {
                  setNewEmail(e.target.value);
                  setNewSent(false);
                  setNewOtp("");
                }}
                placeholder="Enter your new email address"
                className="mt-4 w-full rounded-xl border border-[#e5ddd0] bg-white px-4 py-3 text-sm text-[#211a14] outline-none focus:border-[#ae9160]"
              />

              <button type="button" onClick={sendNewOtp}
                disabled={sending || !newEmail.trim()}
                className={`${buttonClass} mt-3`}>
                {sending ? "Please wait..." : newSent ? "Resend New Email OTP" : "Send OTP to New Email"}
              </button>

              {newSent && (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <input
                      type={showNewOtp ? "text" : "password"}
                      inputMode="numeric"
                      maxLength={6}
                      value={newOtp}
                      onChange={(e) => setNewOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Enter new email OTP"
                      className={otpInputClass}
                    />
                    <button type="button" onClick={() => setShowNewOtp(!showNewOtp)}
                      aria-label={showNewOtp ? "Hide OTP" : "Show OTP"}
                      className="rounded-lg border border-[#e5ddd0] bg-white p-3 text-[#725a37]">
                      {showNewOtp ? "Hide" : "Show"}
                    </button>
                  </div>
                  <button type="button" onClick={verifyNewOtp} disabled={verifying}
                    className={buttonClass}>
                    {verifying ? "Updating..." : "Verify & Update Email"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* MOBILE SECTION - NEXT IMPLEMENTATION */}
        <div className="mt-6 rounded-2xl border border-[#e8dfd0] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f5efe3] text-xl text-[#a18455]">☎</div>
            <div>
              <h2 className="font-serif text-xl text-[#211a14]">Change Mobile Number</h2>
              <p className="mt-1 text-sm text-[#82776a]">
                Current mobile verification followed by new mobile verification.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-[#eee8de] bg-[#faf8f4] p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#a18455]">Verification process</p>
            <div className="mt-4 flex flex-col gap-3 text-sm text-[#493b2d] sm:flex-row sm:items-center">
              <span>01 · Current mobile OTP</span>
              <span className="hidden text-[#b8a78f] sm:inline">→</span>
              <span>02 · New mobile OTP</span>
              <span className="hidden text-[#b8a78f] sm:inline">→</span>
              <span>03 · Update number</span>
            </div>
          </div>

          {!admin?.phone_number && (
            <p className="mt-4 text-xs text-[#92734b]">
              First-time mobile registration will use your registered email for account verification.
            </p>
          )}
          <p className="mt-4 text-xs text-[#998d80]">
            Mobile OTP verification will be enabled after SMS provider configuration.
          </p>
        </div>

        <p className="mt-7 text-center text-[10px] tracking-[0.18em] text-[#a69a8c]">
          ELARVYN · TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </p>
      </div>
    </div>
  );
}

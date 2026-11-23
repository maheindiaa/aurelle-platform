"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { customerApi } from "@/lib/customer-api";

type PendingRegistration = {
  name: string;
  email: string;
  phone: string;
  countryCode: string;
  registrationResponse?: {
    verification?: {
      email?: {
        demo_otp?: string;
      };
      mobile?: {
        demo_otp?: string;
      };
    };
  };
};

export default function VerifyAccountPage() {
  const router = useRouter();

  // Registration details
  const [details, setDetails] = useState<PendingRegistration | null>(null);

  // OTP inputs
  const [emailOtp, setEmailOtp] = useState("");
  const [mobileOtp, setMobileOtp] = useState("");

  // Messages and loading
  const [message, setMessage] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState<"email" | "mobile" | null>(
    null
  );

  // Verification status
  const [emailVerified, setEmailVerified] = useState(false);
  const [mobileVerified, setMobileVerified] = useState(false);

  // Resend cooldown
  const [emailCooldown, setEmailCooldown] = useState(0);
  const [mobileCooldown, setMobileCooldown] = useState(0);

  // Load pending registration details
  useEffect(() => {
    const saved = sessionStorage.getItem("elarvyn_pending_registration");

    if (!saved) {
      router.replace("/register");
      return;
    }

    try {
      const parsed = JSON.parse(saved) as PendingRegistration;

      if (!parsed.email || !parsed.phone || !parsed.countryCode) {
        sessionStorage.removeItem("elarvyn_pending_registration");
        router.replace("/register");
        return;
      }

      setDetails(parsed);

      // Display demo OTP only when backend provides it.
      const emailDemoOtp =
        parsed.registrationResponse?.verification?.email?.demo_otp;

      const mobileDemoOtp =
        parsed.registrationResponse?.verification?.mobile?.demo_otp;

      if (emailDemoOtp || mobileDemoOtp) {
        setMessage(
          `LOCAL DEMO OTP — Email: ${emailDemoOtp ?? "Not available"} | Mobile: ${mobileDemoOtp ?? "Not available"}`
        );
      }
    } catch {
      sessionStorage.removeItem("elarvyn_pending_registration");
      router.replace("/register");
    }
  }, [router]);

  // Resend cooldown timer
  useEffect(() => {
    if (emailCooldown === 0 && mobileCooldown === 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setEmailCooldown((previous) => Math.max(0, previous - 1));
      setMobileCooldown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [emailCooldown, mobileCooldown]);

  // Verify email and mobile OTP
  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (verifying || !details) return;

    if (!emailVerified && !/^\d{6}$/.test(emailOtp)) {
      setMessage("Please enter the 6-digit email OTP.");
      return;
    }

    if (!mobileVerified && !/^\d{6}$/.test(mobileOtp)) {
      setMessage("Please enter the 6-digit mobile OTP.");
      return;
    }

    setVerifying(true);
    setMessage("");

    try {
      // STEP 1: Verify email OTP
      if (!emailVerified) {
        const emailResult = await customerApi.verifyOtp({
          channel: "email",
          destination: details.email,
          otp: emailOtp,
        });

        if (!emailResult.success) {
          throw new Error(
            emailResult.message || "Email verification failed."
          );
        }

        setEmailVerified(true);
        setEmailOtp("");
      }

      // STEP 2: Verify mobile OTP
      if (!mobileVerified) {
        const mobileResult = await customerApi.verifyOtp({
          channel: "sms",
          destination: `${details.countryCode}${details.phone}`,
          otp: mobileOtp,
        });

        if (!mobileResult.success) {
          throw new Error(
            mobileResult.message || "Mobile verification failed."
          );
        }

        setMobileVerified(true);
        setMobileOtp("");

        // Backend activates account after both verifications.
        if (
          mobileResult.account_status === "active" ||
          mobileResult.next_step === "login"
        ) {
          sessionStorage.removeItem("elarvyn_pending_registration");

          setMessage(
            "Your ELARVYN account is now active. Redirecting to login..."
          );

          router.replace("/login");
          return;
        }
      }

      setMessage(
        "Verification successful. Please complete the remaining verification."
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Verification failed. Please try again."
      );
    } finally {
      setVerifying(false);
    }
  };

  // Resend email or mobile OTP
  const handleResend = async (type: "email" | "mobile") => {
    if (!details || resending || verifying) return;

    if (type === "email" && (emailCooldown > 0 || emailVerified)) {
      return;
    }

    if (type === "mobile" && (mobileCooldown > 0 || mobileVerified)) {
      return;
    }

    const destination =
      type === "email"
        ? details.email
        : `${details.countryCode}${details.phone}`;

    setResending(type);
    setMessage("");

    try {
      const result = await customerApi.resendOtp({
        channel: type === "email" ? "email" : "sms",
        destination,
      });

      if (!result.success) {
        if (typeof result.retry_after === "number") {
          if (type === "email") {
            setEmailCooldown(result.retry_after);
          } else {
            setMobileCooldown(result.retry_after);
          }
        }

        throw new Error(
          result.message || "Unable to resend OTP."
        );
      }

      if (type === "email") {
        setEmailCooldown(60);
        setEmailOtp("");
      } else {
        setMobileCooldown(60);
        setMobileOtp("");
      }

      const demoOtp =
        typeof result.demo_otp === "string"
          ? result.demo_otp
          : null;

      setMessage(
        demoOtp
          ? `New ${type} demo OTP: ${demoOtp}`
          : `A new ${type} verification code has been sent.`
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to resend OTP. Please try again."
      );
    } finally {
      setResending(null);
    }
  };

  // Loading screen
  if (!details) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f1e9]">
        <p className="text-sm text-[#81766a]">
          Preparing your verification page...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f1e9] text-[#17120e]">
      <div className="grid min-h-screen lg:grid-cols-2">

        {/* LEFT BRAND SECTION */}

        <section className="relative hidden min-h-screen overflow-hidden bg-[#17120e] lg:block">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage:
                "linear-gradient(0deg, rgba(15,10,7,.82), rgba(15,10,7,.12)), url('https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1400&q=85')",
            }}
          />

          <div className="relative z-10 flex min-h-screen flex-col justify-between p-12 xl:p-16">
            <Link href="/" className="w-fit">
              <span className="font-serif text-3xl tracking-[0.22em] text-[#e7d1a9]">
                ELARVYN
              </span>

              <span className="mt-2 block text-center text-[9px] tracking-[0.3em] text-[#c9a875]">
                FINE JEWELLERY HOUSE
              </span>
            </Link>

            <div className="max-w-lg pb-8">
              <span className="mb-5 block text-xs tracking-[0.25em] text-[#e7d1a9]">
                YOUR JOURNEY BEGINS
              </span>

              <h1 className="font-serif text-5xl leading-[1.15] text-[#f6f1e9] xl:text-6xl">
                A little closer
                <br />
                to timeless elegance.
              </h1>

              <p className="mt-6 max-w-md text-sm leading-7 text-white/80">
                Verify your contact details to complete your
                ELARVYN registration journey.
              </p>
            </div>

            <p className="text-[10px] tracking-[0.2em] text-[#c9a875]">
              TIMELESS BY DESIGN. ETERNAL BY NATURE.
            </p>
          </div>
        </section>

        {/* RIGHT VERIFICATION SECTION */}

        <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
          <div className="w-full max-w-[440px]">

            {/* MOBILE BRAND */}

            <div className="mb-9 text-center lg:hidden">
              <Link href="/">
                <span className="font-serif text-3xl tracking-[0.2em]">
                  ELARVYN
                </span>

                <span className="mt-2 block text-[9px] tracking-[0.3em] text-[#98764b]">
                  FINE JEWELLERY HOUSE
                </span>
              </Link>
            </div>

            {/* HEADING */}

            <div className="mb-8 text-center">
              <span className="text-[10px] font-semibold tracking-[0.25em] text-[#98764b]">
                ACCOUNT SECURITY
              </span>

              <h2 className="mt-4 font-serif text-4xl font-normal sm:text-[42px]">
                Verify Your Account
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#81766a]">
                Verify your email address and mobile number
                to complete registration.
              </p>
            </div>

            {/* VERIFICATION FORM */}

            <form onSubmit={handleVerify} className="space-y-7">

              {/* EMAIL VERIFICATION */}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="block text-sm font-semibold">
                    1. Email Verification
                  </label>

                  {emailVerified && (
                    <span className="text-[10px] font-semibold tracking-wider text-green-700">
                      VERIFIED ✓
                    </span>
                  )}
                </div>

                <p className="mb-3 text-xs leading-5 text-[#81766a]">
                  Verification code for:
                </p>

                <p className="mb-4 break-all text-sm font-medium text-[#29251f]">
                  {details.email}
                </p>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  disabled={emailVerified || verifying}
                  value={emailOtp}
                  onChange={(e) => {
                    setEmailOtp(e.target.value.replace(/\D/g, ""));
                    setMessage("");
                  }}
                  placeholder={
                    emailVerified
                      ? "Email successfully verified"
                      : "Enter 6-digit email OTP"
                  }
                  aria-label="Email verification OTP"
                  className="h-14 w-full border border-[#d7cbbb] bg-white/60 px-4 text-center text-lg tracking-[0.5em] outline-none focus:border-[#98764b] disabled:bg-[#eee9df] disabled:text-green-700"
                />

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[10px] text-[#81766a]">
                    {emailVerified ? "Verification complete" : "6-digit code"}
                  </span>

                  <button
                    type="button"
                    disabled={
                      emailCooldown > 0 ||
                      resending !== null ||
                      emailVerified ||
                      verifying
                    }
                    onClick={() => handleResend("email")}
                    className="text-xs font-medium text-[#98764b] hover:text-[#17120e] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resending === "email"
                      ? "SENDING..."
                      : emailCooldown > 0
                        ? `RESEND IN ${emailCooldown}s`
                        : "RESEND EMAIL OTP"}
                  </button>
                </div>
              </div>

              <div className="h-px bg-[#d8cdbd]" />

              {/* MOBILE VERIFICATION */}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="block text-sm font-semibold">
                    2. Mobile Verification
                  </label>

                  {mobileVerified && (
                    <span className="text-[10px] font-semibold tracking-wider text-green-700">
                      VERIFIED ✓
                    </span>
                  )}
                </div>

                <p className="mb-3 text-xs leading-5 text-[#81766a]">
                  Verification code for:
                </p>

                <p className="mb-4 text-sm font-medium text-[#29251f]">
                  {details.countryCode} {details.phone}
                </p>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  disabled={mobileVerified || verifying}
                  value={mobileOtp}
                  onChange={(e) => {
                    setMobileOtp(e.target.value.replace(/\D/g, ""));
                    setMessage("");
                  }}
                  placeholder={
                    mobileVerified
                      ? "Mobile successfully verified"
                      : "Enter 6-digit mobile OTP"
                  }
                  aria-label="Mobile verification OTP"
                  className="h-14 w-full border border-[#d7cbbb] bg-white/60 px-4 text-center text-lg tracking-[0.5em] outline-none focus:border-[#98764b] disabled:bg-[#eee9df] disabled:text-green-700"
                />

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[10px] text-[#81766a]">
                    {mobileVerified ? "Verification complete" : "6-digit code"}
                  </span>

                  <button
                    type="button"
                    disabled={
                      mobileCooldown > 0 ||
                      resending !== null ||
                      mobileVerified ||
                      verifying
                    }
                    onClick={() => handleResend("mobile")}
                    className="text-xs font-medium text-[#98764b] hover:text-[#17120e] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resending === "mobile"
                      ? "SENDING..."
                      : mobileCooldown > 0
                        ? `RESEND IN ${mobileCooldown}s`
                        : "RESEND MOBILE OTP"}
                  </button>
                </div>
              </div>

              {/* VERIFY BUTTON */}

              <button
                type="submit"
                disabled={
                  verifying ||
                  (emailVerified && mobileVerified)
                }
                className="flex min-h-13 w-full items-center justify-center border border-[#211912] bg-[#211912] px-6 py-4 text-xs font-semibold tracking-[0.18em] text-[#f6f1e9] transition hover:border-[#c9a875] hover:bg-[#c9a875] hover:text-[#17120e] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {verifying
                  ? "VERIFYING..."
                  : emailVerified && mobileVerified
                    ? "ACCOUNT VERIFIED"
                    : "VERIFY & CREATE ACCOUNT →"}
              </button>

            </form>

            {/* MESSAGE */}

            {message && (
              <p
                role="status"
                aria-live="polite"
                className="mt-5 break-words border border-[#c9a875]/50 bg-[#c9a875]/10 px-4 py-3 text-xs leading-6 text-[#66502f]"
              >
                {message}
              </p>
            )}

            {/* BACK LINK */}

            <div className="mt-8 border-t border-[#d8cdbd] pt-6 text-center">
              <Link
                href="/register"
                className="text-xs text-[#81766a] transition hover:text-[#98764b]"
              >
                ← BACK TO REGISTRATION
              </Link>

              <p className="mt-5 text-[10px] tracking-[0.12em] text-[#9b8e80]">
                TIMELESS BY DESIGN. ETERNAL BY NATURE.
              </p>
            </div>

          </div>
        </section>

      </div>
    </main>
  );
}

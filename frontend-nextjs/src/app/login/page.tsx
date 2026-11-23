"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { customerApi } from "@/lib/customer-api";

type LoginMethod = "password" | "otp";

export default function LoginPage() {
  const router = useRouter();

  const [method, setMethod] = useState<LoginMethod>("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleMethodChange = (nextMethod: LoginMethod) => {
    setMethod(nextMethod);
    setMessage("");

    if (nextMethod === "otp") {
      setMessage(
        "OTP login is coming soon. Please use Password Login."
      );
    }
  };

  // CUSTOMER PASSWORD LOGIN
  const handlePasswordLogin = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (loading) return;

    const loginIdentifier = identifier.trim();

    if (!loginIdentifier || !password) {
      setMessage(
        "Please enter your email/mobile number and password."
      );
      return;
    }

    if (password.length > 72) {
      setMessage("Invalid password.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const result = await customerApi.login({
        identifier: loginIdentifier,
        password,
        country_code: "+91",
      });

      if (!result.success) {
        throw new Error(
          result.message || "Login failed. Please try again."
        );
      }

      setMessage("Login successful. Welcome to ELARVYN!");

      // Redirect after successful backend authentication.
      router.replace("/");
      router.refresh();

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f6f1e9] text-[#17120e]">
      <div className="grid min-h-screen lg:grid-cols-2">

        {/* LEFT — BRAND VISUAL */}

        <section className="relative hidden min-h-screen overflow-hidden bg-[#17120e] lg:block">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage:
                "linear-gradient(0deg, rgba(15,10,7,.78), rgba(15,10,7,.12)), url('https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1400&q=85')",
            }}
          />

          <div className="relative z-10 flex min-h-screen flex-col justify-between p-12 xl:p-16">
            <Link href="/" className="inline-block w-fit">
              <span className="font-serif text-3xl tracking-[0.22em] text-[#e7d1a9]">
                ELARVYN
              </span>

              <span className="mt-2 block text-center text-[9px] tracking-[0.3em] text-[#c9a875]">
                FINE JEWELLERY HOUSE
              </span>
            </Link>

            <div className="max-w-lg pb-8">
              <span className="mb-5 block text-xs tracking-[0.25em] text-[#e7d1a9]">
                THE ART OF FINE JEWELLERY
              </span>

              <h1 className="font-serif text-5xl leading-[1.15] text-[#f6f1e9] xl:text-6xl">
                Timeless by design.
                <br />
                Eternal by nature.
              </h1>

              <p className="mt-6 max-w-md text-sm leading-7 text-white/80">
                Discover exceptional craftsmanship and jewellery
                created to become a part of your story.
              </p>
            </div>

            <p className="text-[10px] tracking-[0.2em] text-[#c9a875]">
              A CELEBRATION OF ETERNAL BEAUTY
            </p>
          </div>
        </section>

        {/* RIGHT — LOGIN FORM */}

        <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
          <div className="w-full max-w-[440px]">

            {/* MOBILE BRAND */}

            <div className="mb-12 text-center lg:hidden">
              <Link href="/">
                <span className="font-serif text-3xl tracking-[0.2em] text-[#17120e]">
                  ELARVYN
                </span>

                <span className="mt-2 block text-[9px] tracking-[0.3em] text-[#98764b]">
                  FINE JEWELLERY HOUSE
                </span>
              </Link>
            </div>

            {/* HEADING */}

            <div className="mb-9 text-center">
              <span className="text-[10px] font-semibold tracking-[0.25em] text-[#98764b]">
                YOUR PERSONAL EXPERIENCE
              </span>

              <h2 className="mt-4 font-serif text-4xl font-normal text-[#211912] sm:text-[42px]">
                Welcome to ELARVYN
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#81766a]">
                Sign in to explore your world of fine jewellery.
              </p>
            </div>

            {/* LOGIN METHOD */}

            <div className="mb-7 grid grid-cols-2 border-b border-[#d8cdbd]">
              <button
                type="button"
                onClick={() => handleMethodChange("password")}
                className={`border-b-2 px-3 py-4 text-sm font-semibold tracking-wide transition-colors ${
                  method === "password"
                    ? "border-[#98764b] text-[#211912]"
                    : "border-transparent text-[#8d8173] hover:text-[#211912]"
                }`}
              >
                Password Login
              </button>

              <button
                type="button"
                onClick={() => handleMethodChange("otp")}
                className={`border-b-2 px-3 py-4 text-sm font-semibold tracking-wide transition-colors ${
                  method === "otp"
                    ? "border-[#98764b] text-[#211912]"
                    : "border-transparent text-[#8d8173] hover:text-[#211912]"
                }`}
              >
                OTP Login
              </button>
            </div>

            {/* PASSWORD LOGIN */}

            {method === "password" ? (
              <form
                onSubmit={handlePasswordLogin}
                className="space-y-5"
              >
                <div>
                  <label
                    htmlFor="identifier"
                    className="mb-2 block text-sm font-medium text-[#29251f]"
                  >
                    Email address or mobile number
                  </label>

                  <input
                    id="identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    disabled={loading}
                    onChange={(event) => {
                      setIdentifier(event.target.value);
                      setMessage("");
                    }}
                    placeholder="Enter email or mobile number"
                    className="h-13 w-full border border-[#d7cbbb] bg-white/60 px-4 text-sm text-[#211912] outline-none transition focus:border-[#98764b] focus:ring-1 focus:ring-[#98764b]/30 disabled:opacity-60"
                  />
                </div>

                {/* PASSWORD */}

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="text-sm font-medium text-[#29251f]"
                    >
                      Password
                    </label>

                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-[#98764b] hover:text-[#17120e]"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <div className="flex h-13 items-center border border-[#d7cbbb] bg-white/60 transition focus-within:border-[#98764b] focus-within:ring-1 focus-within:ring-[#98764b]/30">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      disabled={loading}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setMessage("");
                      }}
                      placeholder="Enter your password"
                      className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm text-[#211912] outline-none"
                    />

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="px-4 text-xs font-semibold text-[#98764b] hover:text-[#17120e]"
                    >
                      {showPassword ? "HIDE" : "SHOW"}
                    </button>
                  </div>
                </div>

                {/* SIGN IN BUTTON */}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex min-h-13 w-full items-center justify-center border border-[#211912] bg-[#211912] px-6 py-4 text-xs font-semibold tracking-[0.18em] text-[#f6f1e9] transition-all duration-300 hover:border-[#c9a875] hover:bg-[#c9a875] hover:text-[#17120e] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "SIGNING IN..." : "SIGN IN"}
                  {!loading && <span className="ml-2">→</span>}
                </button>
              </form>
            ) : (
              <div className="border border-[#d7cbbb] bg-white/40 px-5 py-7 text-center">
                <h3 className="font-serif text-2xl">
                  OTP Login
                </h3>

                <p className="mt-3 text-sm leading-6 text-[#81766a]">
                  Passwordless login will be available soon.
                  Please use Password Login for now.
                </p>

                <button
                  type="button"
                  onClick={() => handleMethodChange("password")}
                  className="mt-5 text-xs font-semibold tracking-wider text-[#98764b] hover:text-[#17120e]"
                >
                  USE PASSWORD LOGIN →
                </button>
              </div>
            )}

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

            {/* DIVIDER */}

            <div className="my-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#d8cdbd]" />

              <span className="text-[10px] tracking-[0.15em] text-[#9b8e80]">
                NEW TO ELARVYN?
              </span>

              <div className="h-px flex-1 bg-[#d8cdbd]" />
            </div>

            {/* REGISTER LINK */}

            <Link
              href="/register"
              className="flex min-h-13 w-full items-center justify-center border border-[#a99a88] px-6 py-4 text-xs font-semibold tracking-[0.16em] text-[#29251f] transition hover:border-[#211912] hover:bg-[#211912] hover:text-[#f6f1e9]"
            >
              CREATE AN ACCOUNT
            </Link>

            {/* FOOTER */}

            <div className="mt-10 border-t border-[#d8cdbd] pt-6 text-center">
              <Link
                href="/"
                className="text-xs tracking-wide text-[#81766a] transition hover:text-[#98764b]"
              >
                ← BACK TO ELARVYN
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

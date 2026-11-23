"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { customerApi } from "@/lib/customer-api";

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Default country code: India
  const [countryCode, setCountryCode] = useState("+91");
  const [customCountryCode, setCustomCountryCode] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    terms: false,
  });

  const [message, setMessage] = useState("");

  const updateField = (field: string, value: string | boolean) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setMessage("");
  };

  
  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
        setMessage("Please complete all required fields.");
        return;
    }

    const email = form.email.trim().toLowerCase();
    const finalCountryCode =
        countryCode === "other" ? customCountryCode : countryCode;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setMessage("Please enter a valid email address.");
        return;
    }

    if (!/^\+\d{1,4}$/.test(finalCountryCode)) {
        setMessage("Please enter a valid country calling code.");
        return;
    }

    if (
        finalCountryCode === "+91" &&
        !/^[6-9]\d{9}$/.test(form.phone)
    ) {
        setMessage("Please enter a valid 10-digit Indian mobile number.");
        return;
    }

    if (finalCountryCode !== "+91" && !/^\d{7,15}$/.test(form.phone)) {
        setMessage("Please enter a valid mobile number.");
        return;
    }

    if (form.password.length < 8) {
        setMessage("Password must contain at least 8 characters.");
        return;
    }

    if (form.password !== form.confirmPassword) {
        setMessage("Passwords do not match.");
        return;
    }

    if (!form.terms) {
        setMessage("Please accept the Terms and Conditions.");
        return;
    }

    setLoading(true);
    setMessage("");

    try {
        const result = await customerApi.register({
        name: form.name.trim(),
        email,
        phone: form.phone,
        country_code: finalCountryCode,
        password: form.password,
        confirm_password: form.confirmPassword,
        });

        sessionStorage.setItem(
        "elarvyn_pending_registration",
        JSON.stringify({
            name: form.name.trim(),
            email,
            phone: form.phone,
            countryCode: finalCountryCode,
            registrationResponse: result,
        })
        );

        router.push("/verify-account");
    } catch (error) {
        setMessage(
        error instanceof Error
            ? error.message
            : "Registration failed. Please try again."
        );
    } finally {
        setLoading(false);
    }
    };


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
                BECOME A PART OF OUR STORY
              </span>

              <h1 className="font-serif text-5xl leading-[1.15] text-[#f6f1e9] xl:text-6xl">
                A world of
                <br />
                timeless elegance.
              </h1>

              <p className="mt-6 max-w-md text-sm leading-7 text-white/80">
                Create your ELARVYN account and enjoy a more
                personal journey through fine jewellery.
              </p>
            </div>

            <p className="text-[10px] tracking-[0.2em] text-[#c9a875]">
              TIMELESS BY DESIGN. ETERNAL BY NATURE.
            </p>
          </div>
        </section>

        {/* RIGHT REGISTRATION SECTION */}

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

            {/* PAGE HEADING */}

            <div className="mb-8 text-center">
              <span className="text-[10px] font-semibold tracking-[0.25em] text-[#98764b]">
                JOIN THE HOUSE
              </span>

              <h2 className="mt-4 font-serif text-4xl font-normal sm:text-[42px]">
                Create Account
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#81766a]">
                Begin your personal ELARVYN experience.
              </p>
            </div>

            {/* REGISTRATION FORM */}

            <form onSubmit={handleRegister} className="space-y-5">

              {/* FULL NAME */}

              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-medium"
                >
                  Full Name
                </label>

                <input
                  id="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="Enter your full name"
                  className="h-13 w-full border border-[#d7cbbb] bg-white/60 px-4 text-sm outline-none focus:border-[#98764b]"
                />
              </div>

              {/* EMAIL ADDRESS */}

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email Address
                </label>

                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="Enter your email address"
                  className="h-13 w-full border border-[#d7cbbb] bg-white/60 px-4 text-sm outline-none focus:border-[#98764b]"
                />
              </div>

              {/* MOBILE NUMBER AND COUNTRY CODE */}

              <div>
                <label
                  htmlFor="phone"
                  className="mb-2 block text-sm font-medium"
                >
                  Mobile Number
                </label>

                <div className="flex min-h-13 border border-[#d7cbbb] bg-white/60 focus-within:border-[#98764b]">

                  <select
                    aria-label="Country calling code"
                    value={countryCode}
                    onChange={(e) => {
                      setCountryCode(e.target.value);
                      setMessage("");
                    }}
                    className="w-[125px] shrink-0 border-r border-[#d7cbbb] bg-transparent px-2 text-sm outline-none"
                  >
                    <option value="+91">+91 India</option>
                    <option value="+1">+1 USA</option>
                    <option value="+44">+44 UK</option>
                    <option value="+971">+971 UAE</option>
                    <option value="+61">+61 Australia</option>
                    <option value="+65">+65 Singapore</option>
                    <option value="+49">+49 Germany</option>
                    <option value="+33">+33 France</option>
                    <option value="+81">+81 Japan</option>
                    <option value="other">Other</option>
                  </select>

                  <input
                    id="phone"
                    type="tel"
                    required
                    autoComplete="tel-national"
                    maxLength={15}
                    value={form.phone}
                    onChange={(e) =>
                      updateField(
                        "phone",
                        e.target.value.replace(/\D/g, "").slice(0, 15)
                      )
                    }
                    placeholder="Enter mobile number"
                    className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
                  />
                </div>

                {/* CUSTOM COUNTRY CODE */}

                {countryCode === "other" && (
                  <input
                    type="text"
                    value={customCountryCode}
                    onChange={(e) =>
                      setCustomCountryCode(
                        e.target.value.replace(/[^\d+]/g, "")
                      )
                    }
                    placeholder="Enter country code, e.g. +27"
                    className="mt-2 h-12 w-full border border-[#d7cbbb] bg-white/60 px-4 text-sm outline-none focus:border-[#98764b]"
                  />
                )}

              </div>

              {/* CREATE PASSWORD */}

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium"
                >
                  Create Password
                </label>

                <div className="flex h-13 items-center border border-[#d7cbbb] bg-white/60 focus-within:border-[#98764b]">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => updateField("password", e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="px-4 text-xs font-semibold text-[#98764b]"
                  >
                    {showPassword ? "HIDE" : "SHOW"}
                  </button>
                </div>
              </div>

              {/* CONFIRM PASSWORD */}

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium"
                >
                  Confirm Password
                </label>

                <div className="flex h-13 items-center border border-[#d7cbbb] bg-white/60 focus-within:border-[#98764b]">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={(e) =>
                      updateField("confirmPassword", e.target.value)
                    }
                    placeholder="Re-enter your password"
                    className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm outline-none"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="px-4 text-xs font-semibold text-[#98764b]"
                  >
                    {showConfirmPassword ? "HIDE" : "SHOW"}
                  </button>
                </div>
              </div>

              {/* TERMS AND CONDITIONS */}

              <label className="flex cursor-pointer items-start gap-3 text-xs leading-6 text-[#766a5e]">
                <input
                  type="checkbox"
                  checked={form.terms}
                  onChange={(e) => updateField("terms", e.target.checked)}
                  className="mt-1 accent-[#98764b]"
                />

                <span>
                  I agree to ELARVYN's{" "}
                  <Link
                    href="/terms"
                    className="font-semibold text-[#98764b] underline"
                  >
                    Terms and Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    className="font-semibold text-[#98764b] underline"
                  >
                    Privacy Policy
                  </Link>.
                </span>
              </label>

              {/* CREATE ACCOUNT BUTTON */}

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-13 w-full items-center justify-center border border-[#211912] bg-[#211912] px-6 py-4 text-xs font-semibold tracking-[0.18em] text-[#f6f1e9] transition hover:border-[#c9a875] hover:bg-[#c9a875] hover:text-[#17120e] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT →"}
              </button>

            </form>

            {/* VALIDATION MESSAGE */}

            {message && (
              <p
                role="status"
                className="mt-5 border border-[#c9a875]/50 bg-[#c9a875]/10 px-4 py-3 text-xs leading-6 text-[#66502f]"
              >
                {message}
              </p>
            )}

            {/* SIGN IN LINK */}

            <div className="my-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#d8cdbd]" />

              <span className="text-[10px] tracking-[0.15em] text-[#9b8e80]">
                ALREADY A MEMBER?
              </span>

              <div className="h-px flex-1 bg-[#d8cdbd]" />
            </div>

            <Link
              href="/login"
              className="flex min-h-13 w-full items-center justify-center border border-[#a99a88] px-6 py-4 text-xs font-semibold tracking-[0.16em] text-[#29251f] transition hover:border-[#211912] hover:bg-[#211912] hover:text-[#f6f1e9]"
            >
              SIGN IN
            </Link>

            {/* BACK TO HOMEPAGE */}

            <div className="mt-9 border-t border-[#d8cdbd] pt-6 text-center">
              <Link
                href="/"
                className="text-xs text-[#81766a] hover:text-[#98764b]"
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

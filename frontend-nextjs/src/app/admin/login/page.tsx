"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

type CsrfResponse = {
  status: string;
  csrf: {
    name: string;
    hash: string;
  };
};

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [csrf, setCsrf] = useState<CsrfResponse["csrf"] | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function initializeCsrf() {
    const response = await fetch(`${API}/api/admin/csrf`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Unable to initialize secure login.");
    }

    const result: CsrfResponse = await response.json();

    if (!result.csrf?.hash || !result.csrf?.name) {
      throw new Error("Security token unavailable. Please refresh.");
    }

    setCsrf(result.csrf);
    return result.csrf;
  }

  useEffect(() => {
    initializeCsrf().catch(() => {
      setError("Backend connection failed. Please check the CI4 server.");
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!csrf) {
      setError("Security token is not ready. Please refresh the page.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API}/api/admin/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrf.hash,
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Login failed.");
      }

      router.replace("/admin/campaigns");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";

      setError(message);

      // Get a fresh CSRF token for the next attempt.
      try {
        await initializeCsrf();
      } catch {
        setError(`${message} Please refresh the page.`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0c0b09] px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-10 text-center">
          <p className="font-serif text-3xl tracking-[0.28em] text-[#c6aa78]">
            ELARVYN
          </p>
          <p className="mt-2 text-[9px] tracking-[0.4em] text-[#a89570]">
            FINE JEWELLERY HOUSE
          </p>
        </div>

        <div className="border border-[#756342]/40 bg-[#15130f] p-8 sm:p-10">
          <p className="mb-3 text-[10px] tracking-[0.3em] text-[#bda477]">
            PRIVATE ACCESS
          </p>

          <h1 className="mb-2 font-serif text-3xl text-white">
            Admin Login
          </h1>

          <p className="mb-8 text-sm text-[#aaa49a]">
            Sign in to manage your ELARVYN store.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-xs text-[#d5c7a8]">
                Email Address
              </label>

              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#65573d] bg-[#0c0b09] px-4 py-3 text-sm text-white outline-none focus:border-[#c6aa78]"
                placeholder="admin@example.com"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-[#d5c7a8]">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-[#65573d] bg-[#0c0b09] px-4 py-3 pr-16 text-sm text-white outline-none focus:border-[#c6aa78]"
                  placeholder="Enter your password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#c6aa78] hover:text-white"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs leading-5 text-red-400">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !csrf}
              className="w-full bg-[#c6aa78] py-3.5 text-xs font-semibold tracking-[0.2em] text-[#17130d] transition hover:bg-[#d9bd8c] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "SIGNING IN..." : "SIGN IN"}
            </button>
          </form>

          <p className="mt-8 text-center text-[10px] tracking-wider text-[#777168]">
            AUTHORIZED PERSONNEL ONLY
          </p>
        </div>

        <p className="mt-6 text-center text-[10px] text-[#777168]">
          ELARVYN — TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </p>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { fetchStoreAdminCsrf, STORE_ADMIN_API_BASE } from "@/lib/store-admin/api";

export default function StoreAdminLoginPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [csrfReady, setCsrfReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAndInit() {
      try {
        // If already authenticated as Store Admin, go straight to dashboard.
        const meRes = await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/me`, {
          credentials: "include",
          cache: "no-store",
        });
        if (meRes.ok) {
          router.replace("/store-admin/dashboard");
          return;
        }
      } catch {
        // Ignore and continue to login initialization
      }

      try {
        await fetchStoreAdminCsrf();
        if (active) setCsrfReady(true);
      } catch {
        if (active) {
          setError("Unable to reach the ELARVYN server. Please verify the backend is running.");
        }
      }
    }

    checkAndInit();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const csrfHash = await fetchStoreAdminCsrf();

      const res = await fetch(`${STORE_ADMIN_API_BASE}/api/store-admin/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-TOKEN": csrfHash,
        },
        body: JSON.stringify({
          user_id: userId.trim().toUpperCase(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Invalid User ID or password.");
      }

      router.replace("/store-admin/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#120e0b] px-5 py-12">
      <div className="w-full max-w-md">
        {/* BRAND */}
        <div className="mb-9 text-center">
          <p className="font-serif text-3xl tracking-[0.28em] text-[#e7d1a9]">
            ELARVYN
          </p>
          <p className="mt-2 text-[10px] tracking-[0.34em] text-[#b79a6b]">
            FINE JEWELLERY HOUSE
          </p>
        </div>

        {/* LOGIN CARD */}
        <div className="border border-[#c9a875]/30 bg-[#19130f] p-8 shadow-2xl sm:p-10">
          <p className="text-[10px] font-semibold tracking-[0.28em] text-[#c9a875]">
            BOUTIQUE OPERATIONS PORTAL
          </p>

          <h1 className="mt-2 font-serif text-3xl text-[#fbf7ef]">
            Store Admin Sign In
          </h1>

          <p className="mt-2 text-xs leading-5 text-[#afa393]">
            Sign in with your assigned Store Admin User ID and password to manage your boutique.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="store-admin-user-id"
                className="mb-2 block text-xs font-medium tracking-wider text-[#dfd1ba]"
              >
                USER ID
              </label>
              <input
                id="store-admin-user-id"
                type="text"
                required
                autoComplete="username"
                value={userId}
                onChange={(e) => setUserId(e.target.value.toUpperCase())}
                placeholder="e.g. ELV-MUM-001"
                className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-3 font-mono text-sm text-white outline-none transition focus:border-[#c9a875]"
              />
            </div>

            <div>
              <label
                htmlFor="store-admin-password"
                className="mb-2 block text-xs font-medium tracking-wider text-[#dfd1ba]"
              >
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="store-admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full border border-[#5d4d37] bg-[#120e0b] px-4 py-3 pr-16 text-sm text-white outline-none transition focus:border-[#c9a875]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#c9a875] hover:text-[#e7d1a9]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="border border-red-400/40 bg-red-950/40 px-3.5 py-2.5 text-xs leading-5 text-red-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !csrfReady}
              className="w-full bg-[#c9a875] py-3.5 text-xs font-semibold tracking-[0.2em] text-[#17120e] transition hover:bg-[#dec08f] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "VERIFYING..." : "SIGN IN TO STORE"}
            </button>
          </form>

          {/* RECOVERY LINKS */}
          <div className="mt-6 flex items-center justify-between border-t border-[#c9a875]/15 pt-5 text-xs">
            <Link
              href="/store-admin/forgot-user-id"
              className="text-[#c9a875] underline-offset-4 hover:text-[#e7d1a9] hover:underline"
            >
              Forgot User ID?
            </Link>
            <Link
              href="/store-admin/forgot-password"
              className="text-[#c9a875] underline-offset-4 hover:text-[#e7d1a9] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          {/* CONTACT MASTER ADMIN */}
          <div className="mt-5 border border-[#c9a875]/20 bg-[#120e0b]/80 p-4 text-center">
            <p className="text-xs text-[#cfc3b2]">
              Having trouble accessing your account?{" "}
              <span className="font-medium text-[#e7d1a9]">Contact Master Admin.</span>
            </p>
            <p className="mt-1.5 text-[11px] leading-4 text-[#8c7e6d]">
              Submit a User ID or Password recovery request above for verified Master Admin approval.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-[10px] tracking-[0.22em] text-[#857766]">
          TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </p>
      </div>
    </main>
  );
}

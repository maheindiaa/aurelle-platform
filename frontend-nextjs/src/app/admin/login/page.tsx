"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function initialize() {
      try {
        const response = await fetch(`${API}/api/admin/csrf`, {
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) throw new Error("Unable to initialize secure login.");

        const result: CsrfResponse = await response.json();
        setCsrf(result.csrf);
      } catch {
        setError("Backend connection failed. Please check the CI4 server.");
      }
    }

    initialize();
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
        },
        body: JSON.stringify({
          email,
          password,
          [csrf.name]: csrf.hash,
        }),
      });

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Login failed.");
      }

      router.replace("/admin/campaigns");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0c0b09] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <p className="text-[#c6aa78] text-3xl tracking-[0.28em] font-serif">
            ELARVYN
          </p>
          <p className="text-[9px] tracking-[0.4em] text-[#a89570] mt-2">
            FINE JEWELLERY HOUSE
          </p>
        </div>

        <div className="border border-[#756342]/40 bg-[#15130f] p-8 sm:p-10">
          <p className="text-[#bda477] text-[10px] tracking-[0.3em] mb-3">
            PRIVATE ACCESS
          </p>

          <h1 className="text-white text-3xl font-serif mb-2">
            Admin Login
          </h1>

          <p className="text-[#aaa49a] text-sm mb-8">
            Sign in to manage your ELARVYN store.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[#d5c7a8] text-xs mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0c0b09] border border-[#65573d] px-4 py-3 text-white text-sm outline-none focus:border-[#c6aa78]"
                placeholder="admin@example.com"
              />
            </div>

            <div>
              <label className="block text-[#d5c7a8] text-xs mb-2">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0c0b09] border border-[#65573d] px-4 py-3 text-white text-sm outline-none focus:border-[#c6aa78]"
                placeholder="Enter your password"
              />
            </div>

            {error && (
              <p className="text-red-400 text-xs leading-5">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !csrf}
              className="w-full bg-[#c6aa78] text-[#17130d] py-3.5 text-xs tracking-[0.2em] font-semibold hover:bg-[#d9bd8c] disabled:opacity-50 transition"
            >
              {loading ? "SIGNING IN..." : "SIGN IN"}
            </button>
          </form>

          <p className="text-center text-[#777168] text-[10px] mt-8 tracking-wider">
            AUTHORIZED PERSONNEL ONLY
          </p>
        </div>

        <p className="text-center text-[#777168] text-[10px] mt-6">
          ELARVYN — TIMELESS BY DESIGN. ETERNAL BY NATURE.
        </p>
      </div>
    </main>
  );
}

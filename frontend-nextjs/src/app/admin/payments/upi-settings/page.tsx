"use client";

import { useCallback, useEffect, useState } from "react";
import { paymentApi } from "@/lib/admin/payment-api";

type Settings = {
  upi_id?: string;
  merchant_name?: string;
  instructions?: string;
  is_enabled?: number | boolean;
  payment_mode?: string;
  qr_payment_enabled?: number | boolean;
  bank_transfer_enabled?: number | boolean;
  default_qr_id?: number | null;
};

type QR = {
  id: number;
  title: string;
  provider: string;
  is_active: number | boolean;
  is_primary: number | boolean;
};

const input =
  "mt-2 w-full rounded-xl border border-[#e7dfd2] bg-white px-4 py-3 text-sm outline-none focus:border-[#a18455]";

const button =
  "rounded-xl bg-[#211912] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#a18455] disabled:opacity-50";

export default function UpiSettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    upi_id: "",
    merchant_name: "ELARVYN",
    instructions: "",
    is_enabled: false,
    payment_mode: "demo",
    qr_payment_enabled: true,
    bank_transfer_enabled: false,
    default_qr_id: null,
  });
  const [qrs, setQrs] = useState<QR[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, q] = await Promise.all([
        paymentApi<{ settings: Settings }>("/api/admin/payments/upi-settings"),
        paymentApi<{ qr_codes: QR[] }>("/api/admin/payments/qr-codes"),
      ]);

      if (s.settings) {
        setSettings(prev => ({ ...prev, ...s.settings }));
      }
      setQrs(q.qr_codes || []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(prev => ({ ...prev, [key]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await paymentApi("/api/admin/payments/upi-settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      setMessage("Payment settings saved successfully.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleEnabled(value: boolean) {
    update("is_enabled", value);
    try {
      await paymentApi("/api/admin/payments/upi-settings/status", {
        method: "PATCH",
        body: JSON.stringify({ is_enabled: value }),
      });
      setMessage(value ? "UPI payments enabled." : "UPI payments disabled.");
    } catch (e) {
      update("is_enabled", !value);
      setError(e instanceof Error ? e.message : "Unable to update status.");
    }
  }

  if (loading) {
    return <div className="min-h-screen bg-[#f5f2ec] p-8 text-sm text-[#827666]">Loading payment settings...</div>;
  }

  return (
    <main className="min-h-screen space-y-7 bg-[#f5f2ec] p-4 text-[#30251d] md:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#a18455]">ELARVYN / CONFIGURATION</p>
          <h1 className="mt-2 font-serif text-3xl">Payment Settings</h1>
          <p className="mt-2 text-sm text-[#827666]">Configure UPI, QR and bank transfer options.</p>
        </div>
        <a href="/admin" 
        className="inline-flex items-center justify-center gap-2 bg-[#b58b48] px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-all duration-300 hover:bg-[#a18455]">
        ← Back to Dashboard</a>
      </header>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</div>}

      <form onSubmit={save} className="space-y-6">
        <section className="rounded-2xl border border-[#e8dfd1] bg-white p-5 shadow-sm md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl">UPI Payment Status</h2>
              <p className="mt-1 text-xs text-[#827666]">Enable or disable UPI payments for customers.</p>
            </div>
            <button type="button" onClick={() => toggleEnabled(!Boolean(settings.is_enabled))}
              className={`rounded-full px-5 py-2 text-xs font-bold ${settings.is_enabled ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
              {settings.is_enabled ? "● ENABLED" : "○ DISABLED"}
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e8dfd1] bg-white p-5 shadow-sm md:p-7">
          <h2 className="font-serif text-xl">Payment Environment</h2>
          <p className="mt-1 text-xs text-[#827666]">Choose the mode used by the payment configuration.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {["demo", "live"].map(mode => (
              <button key={mode} type="button" onClick={() => update("payment_mode", mode)}
                className={`rounded-xl border p-4 text-left ${settings.payment_mode === mode ? "border-[#a18455] bg-[#f8f4ed]" : "border-[#e7dfd2]"}`}>
                <span className="block text-sm font-bold capitalize">{mode} mode</span>
                <span className="mt-1 block text-xs text-[#827666]">
                  {mode === "demo" ? "Testing and development configuration" : "Production configuration"}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-4 rounded-lg bg-[#faf7f1] p-3 text-xs text-[#80613a]">
            Note: Selecting Live does not integrate a payment gateway automatically. Verify the merchant account and payment flow before accepting real payments.
          </p>
        </section>

        <section className="rounded-2xl border border-[#e8dfd1] bg-white p-5 shadow-sm md:p-7">
          <h2 className="font-serif text-xl">UPI Merchant Details</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-xs font-semibold">
              Merchant Name
              <input className={input} value={settings.merchant_name || ""}
                onChange={e => update("merchant_name", e.target.value)} placeholder="ELARVYN Jewellery" />
            </label>
            <label className="text-xs font-semibold">
              UPI ID
              <input className={input} value={settings.upi_id || ""}
                onChange={e => update("upi_id", e.target.value)} placeholder="merchant@upi" />
            </label>
          </div>
          <label className="mt-4 block text-xs font-semibold">
            Customer Payment Instructions
            <textarea className={`${input} min-h-28`} value={settings.instructions || ""}
              onChange={e => update("instructions", e.target.value)}
              placeholder="Enter instructions shown to customers..." />
          </label>
        </section>

        <section className="rounded-2xl border border-[#e8dfd1] bg-white p-5 shadow-sm md:p-7">
          <h2 className="font-serif text-xl">Payment Channels</h2>
          <p className="mt-1 text-xs text-[#827666]">Choose the payment methods customers can use.</p>

          <div className="mt-5 space-y-4">
            {[
              ["qr_payment_enabled", "UPI QR Payments", "Accept payments using PhonePe, Google Pay and Paytm QR."],
              ["bank_transfer_enabled", "Bank Transfer", "Show bank account transfer details during checkout."],
            ].map(([key, title, description]) => (
              <label key={key} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#eee7dc] p-4">
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="mt-1 block text-xs text-[#827666]">{description}</span>
                </span>
                <input type="checkbox" checked={Boolean(settings[key as keyof Settings])}
                  onChange={e => update(key as keyof Settings, e.target.checked)}
                  className="h-5 w-5 accent-[#a18455]" />
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#e8dfd1] bg-white p-5 shadow-sm md:p-7">
          <h2 className="font-serif text-xl">Default QR Code</h2>
          <p className="mt-1 text-xs text-[#827666]">Choose which active QR should be shown first.</p>
          <select className={input} value={settings.default_qr_id || ""}
            onChange={e => update("default_qr_id", e.target.value ? Number(e.target.value) : null)}>
            <option value="">Use primary QR / no default selected</option>
            {qrs.filter(q => Boolean(q.is_active)).map(q => (
              <option key={q.id} value={q.id}>{q.title} — {q.provider}</option>
            ))}
          </select>
          <a href="/admin/payments/qr-codes" className="mt-3 inline-block text-xs font-semibold text-[#a18455] underline">
            Manage QR Codes ↗
          </a>
        </section>

        <div className="flex flex-wrap gap-3">
          <button disabled={saving} className={button}>{saving ? "Saving..." : "Save Payment Settings"}</button>
          <button type="button" onClick={load} className="rounded-xl border border-[#e7dfd2] px-5 py-3 text-xs font-semibold">Reload</button>
        </div>
      </form>
    </main>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { paymentApi, paymentFile } from "@/lib/admin/payment-api";

type QR = {
  id: number;
  title: string;
  provider: string;
  merchant_name: string;
  upi_id: string;
  is_active: number | boolean;
  is_primary: number | boolean;
  slot_number: number;
};

const emptyForm = {
  title: "",
  provider: "phonepe",
  merchant_name: "",
  upi_id: "",
};

const inputClass =
  "w-full rounded-xl border border-[#e7dfd2] bg-white px-4 py-3 text-sm text-[#30251d] outline-none transition focus:border-[#a18455] focus:ring-2 focus:ring-[#a18455]/10";

const buttonClass =
  "rounded-xl bg-[#211912] px-4 py-2.5 text-xs font-semibold tracking-wide text-white transition hover:bg-[#a18455] disabled:cursor-not-allowed disabled:opacity-50";

export default function QrCodesPage() {
  const [codes, setCodes] = useState<QR[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [image, setImage] = useState<File | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [preview, setPreview] = useState("");
  const [previewTitle, setPreviewTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCodes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await paymentApi<{ qr_codes: QR[] }>(
        "/api/admin/payments/qr-codes"
      );
      setCodes(data.qr_codes || []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load QR codes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCodes();
  }, [loadCodes]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function resetForm() {
    setForm(emptyForm);
    setImage(null);
    setEditing(null);
    const el = document.getElementById("qr-upload-image") as HTMLInputElement | null;
    if (el) el.value = "";
  }

  function editCode(code: QR) {
    setEditing(code.id);
    setForm({
      title: code.title,
      provider: code.provider,
      merchant_name: code.merchant_name || "",
      upi_id: code.upi_id || "",
    });
    setImage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveQr(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.title.trim()) {
      setError("QR title is required.");
      return;
    }

    if (!editing && !image) {
      setError("Please select a QR image.");
      return;
    }

    if (image && image.size > 3 * 1024 * 1024) {
      setError("Image must be 3 MB or smaller.");
      return;
    }

    if (image && !["image/png", "image/jpeg", "image/webp"].includes(image.type)) {
      setError("Only PNG, JPG and WEBP images are allowed.");
      return;
    }

    setSaving(true);

    try {
      if (editing) {
        await paymentApi(`/api/admin/payments/qr-codes/${editing}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });

        if (image) {
          const fd = new FormData();
          fd.append("image", image);
          await paymentApi(`/api/admin/payments/qr-codes/${editing}/image`, {
            method: "POST",
            body: fd,
          });
        }

        setMessage("QR details updated successfully.");
      } else {
        const fd = new FormData();
        fd.append("title", form.title.trim());
        fd.append("provider", form.provider);
        fd.append("merchant_name", form.merchant_name);
        fd.append("upi_id", form.upi_id);
        fd.append("image", image as File);

        await paymentApi("/api/admin/payments/qr-codes", {
          method: "POST",
          body: fd,
        });

        setMessage("QR code uploaded. Activate it when ready.");
      }

      resetForm();
      await loadCodes();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save QR code.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(code: QR) {
    try {
      await paymentApi(`/api/admin/payments/qr-codes/${code.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !Boolean(code.is_active) }),
      });
      setMessage("QR status updated.");
      await loadCodes();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update status.");
    }
  }

  async function setPrimary(code: QR) {
    try {
      await paymentApi(`/api/admin/payments/qr-codes/${code.id}/primary`, {
        method: "PATCH",
        body: JSON.stringify({}),
      });
      setMessage("Primary QR updated.");
      await loadCodes();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to set primary QR.");
    }
  }

  async function deleteCode(code: QR) {
    if (!window.confirm(`Delete "${code.title}" permanently?`)) return;

    try {
      await paymentApi(`/api/admin/payments/qr-codes/${code.id}`, {
        method: "DELETE",
      });
      setMessage("QR code deleted.");
      await loadCodes();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete QR.");
    }
  }

  async function openPreview(code: QR) {
    try {
      const url = await paymentFile(
        `/api/admin/payments/qr-codes/${code.id}/preview`
      );
      setPreview(url);
      setPreviewTitle(code.title);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Preview unavailable.");
    }
  }

  return (
    <main className="min-h-screen space-y-7 bg-[#f5f2ec] p-4 text-[#30251d] md:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#a18455]">
            ELARVYN / PAYMENT CONTROL
          </p>
          <h1 className="mt-2 font-serif text-3xl">QR Code Management</h1>
          <p className="mt-2 text-sm text-[#827666]">
            Manage PhonePe, Google Pay, Paytm and other UPI QR codes.
          </p>
        </div>
        <a href="/admin" className="inline-flex items-center justify-center gap-2 bg-[#b58b48] px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-all duration-300 hover:bg-[#a18455]">
          ← Back to Dashboard
        </a>
      </header>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</div>}

      <section className="rounded-2xl border border-[#e8dfd1] bg-white p-5 shadow-sm md:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl">{editing ? "Edit QR Code" : "Add New QR Code"}</h2>
            <p className="mt-1 text-xs text-[#827666]">Maximum 4 QR codes per store.</p>
          </div>
          {editing !== null && (
            <button type="button" onClick={resetForm} className="text-xs font-semibold text-[#a18455]">
              Cancel edit
            </button>
          )}
        </div>

        <form onSubmit={saveQr} className="grid gap-4 md:grid-cols-2">
          <label className="text-xs font-semibold">
            QR Display Name
            <input className={`${inputClass} mt-2`} value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. ELARVYN PhonePe QR" maxLength={150} />
          </label>

          <label className="text-xs font-semibold">
            Payment Provider
            <select className={`${inputClass} mt-2`} value={form.provider}
              onChange={e => setForm({ ...form, provider: e.target.value })}>
              <option value="phonepe">PhonePe</option>
              <option value="gpay">Google Pay</option>
              <option value="paytm">Paytm</option>
              <option value="other">Other UPI</option>
            </select>
          </label>

          <label className="text-xs font-semibold">
            Merchant / Account Holder
            <input className={`${inputClass} mt-2`} value={form.merchant_name}
              onChange={e => setForm({ ...form, merchant_name: e.target.value })}
              placeholder="ELARVYN Jewellery" maxLength={150} />
          </label>

          <label className="text-xs font-semibold">
            UPI ID
            <input className={`${inputClass} mt-2`} value={form.upi_id}
              onChange={e => setForm({ ...form, upi_id: e.target.value })}
              placeholder="merchant@upi" maxLength={150} />
          </label>

          <label className="text-xs font-semibold md:col-span-2">
            QR Image {editing ? "(Optional — select to replace existing image)" : ""}
            <input id="qr-upload-image" type="file" accept="image/png,image/jpeg,image/webp"
              className={`${inputClass} mt-2 file:mr-4 file:rounded-lg file:border-0 file:bg-[#f5f2ec] file:px-3 file:py-2`}
              onChange={e => setImage(e.target.files?.[0] || null)} />
            <span className="mt-1 block text-[11px] font-normal text-[#827666]">PNG, JPG or WEBP · Maximum 3 MB</span>
          </label>

          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button disabled={saving || (!editing && codes.length >= 4)} className={buttonClass}>
              {saving ? "Saving..." : editing ? "Save Changes" : "Upload QR"}
            </button>
            {editing !== null && (
              <button type="button" onClick={resetForm}
                className="rounded-xl border border-[#e7dfd2] px-4 py-2.5 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl">Your QR Collection</h2>
            <p className="mt-1 text-xs text-[#827666]">{codes.length} of 4 slots occupied</p>
          </div>
          <button onClick={loadCodes} className="text-xs font-semibold text-[#a18455]">↻ Refresh</button>
        </div>

        {loading ? <p className="py-8 text-sm text-[#827666]">Loading QR codes...</p> : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map(index => {
              const code = codes[index];
              return (
                <article key={code?.id || `empty-${index}`}
                  className="rounded-2xl border border-[#e8dfd1] bg-white p-4 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#a18455]">
                      QR SLOT 0{index + 1}
                    </span>
                    {code?.is_primary && <span className="rounded-full bg-[#f3ead9] px-2 py-1 text-[9px] font-bold text-[#8c6d3f]">PRIMARY</span>}
                  </div>

                  {code ? (
                    <>
                      <div className="flex h-36 items-center justify-center rounded-xl bg-[#f7f5f1]">
                        <div className="text-center">
                          <div className="text-3xl">▦</div>
                          <p className="mt-2 text-xs font-semibold">{code.provider.toUpperCase()}</p>
                          <button onClick={() => openPreview(code)} className="mt-2 text-[11px] text-[#a18455] underline">Preview QR</button>
                        </div>
                      </div>
                      <h3 className="mt-4 font-serif text-lg">{code.title}</h3>
                      <p className="mt-1 text-xs text-[#827666]">{code.merchant_name || "Merchant not specified"}</p>
                      <p className="mt-1 break-all text-[11px] text-[#827666]">{code.upi_id || "UPI ID not specified"}</p>

                      <div className="mt-3 flex items-center justify-between">
                        <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${code.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                          {code.is_active ? "Active" : "Inactive"}
                        </span>
                        <button onClick={() => toggleStatus(code)} className="text-[11px] font-semibold text-[#a18455]">
                          {code.is_active ? "Disable" : "Activate"}
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button onClick={() => editCode(code)} className="rounded-lg border border-[#e7dfd2] py-2 text-[11px] font-semibold">Edit</button>
                        <button onClick={() => setPrimary(code)} disabled={!code.is_active || Boolean(code.is_primary)}
                          className="rounded-lg bg-[#f3ead9] py-2 text-[11px] font-semibold text-[#80613a] disabled:opacity-40">
                          {code.is_primary ? "Primary" : "Set Primary"}
                        </button>
                        <button onClick={() => deleteCode(code)}
                          className="col-span-2 rounded-lg border border-red-100 py-2 text-[11px] font-semibold text-red-600">
                          Delete QR
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-[#dfd5c6] bg-[#faf9f6] text-center">
                      <span className="text-3xl text-[#c7b99f]">＋</span>
                      <p className="mt-3 text-sm font-semibold">Empty Slot</p>
                      <p className="mt-1 text-[11px] text-[#827666]">Add a payment QR</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPreview("")}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center"
            onClick={e => e.stopPropagation()}>
            <h3 className="font-serif text-xl">{previewTitle}</h3>
            <img src={preview} alt="Payment QR" className="mx-auto mt-5 max-h-80 w-auto object-contain" />
            <button onClick={() => setPreview("")} className={`${buttonClass} mt-5 w-full`}>Close Preview</button>
          </div>
        </div>
      )}
    </main>
  );
}

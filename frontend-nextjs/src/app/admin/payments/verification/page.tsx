"use client";

import { useCallback, useEffect, useState } from "react";
import { paymentApi, paymentFile } from "@/lib/admin/payment-api";

type Payment = {
  id: number;
  order_id: number;
  order_number?: string;
  customer_id?: number;
  payment_method: string;
  transaction_reference: string;
  amount: string | number;
  status: string;
  review_note?: string;
  created_at: string;
};

const input =
  "rounded-xl border border-[#e7dfd2] bg-white px-4 py-3 text-sm outline-none focus:border-[#a18455]";

const button =
  "rounded-xl bg-[#211912] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#a18455] disabled:opacity-50";

export default function PaymentVerificationPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [status, setStatus] = useState("all");
  const [method, setMethod] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Payment | null>(null);
  const [proof, setProof] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== "all") params.set("status", status);
      if (method !== "all") params.set("method", method);
      if (search.trim()) params.set("search", search.trim());

      const data = await paymentApi<{ payments: Payment[] }>(
        `/api/admin/payments?${params.toString()}`
      );
      setPayments(data.payments || []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load payments.");
    } finally {
      setLoading(false);
    }
  }, [status, method, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadPayments(), 250);
    return () => window.clearTimeout(timer);
  }, [loadPayments]);

  useEffect(() => {
    return () => {
      if (proof) URL.revokeObjectURL(proof);
    };
  }, [proof]);

  async function openDetails(payment: Payment) {
    setSelected(payment);
    setReviewNote("");
    setProof("");

    try {
      const url = await paymentFile(`/api/admin/payments/${payment.id}/proof`);
      setProof(url);
    } catch {
      // A payment may not contain a proof file.
      setProof("");
    }
  }

  async function review(action: "approve" | "reject") {
    if (!selected) return;

    if (action === "reject" && !reviewNote.trim()) {
      setError("Enter a rejection reason before rejecting.");
      return;
    }

    const promptText = action === "approve"
      ? "Confirm that you have independently verified this payment in your merchant/bank account?"
      : "Are you sure you want to reject this payment?";

    if (!window.confirm(promptText)) return;

    setWorking(true);
    setError("");
    setMessage("");

    try {
      await paymentApi(`/api/admin/payments/${selected.id}/${action}`, {
        method: "POST",
        body: JSON.stringify(action === "reject" ? { review_note: reviewNote } : {}),
      });

      setMessage(action === "approve" ? "Payment approved." : "Payment rejected.");
      setSelected(null);
      await loadPayments();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to process payment.");
    } finally {
      setWorking(false);
    }
  }

  const pending = payments.filter(p => p.status === "pending").length;
  const approved = payments.filter(p => p.status === "approved").length;
  const rejected = payments.filter(p => p.status === "rejected").length;

  return (
    <main className="min-h-screen space-y-7 bg-[#f5f2ec] p-4 text-[#30251d] md:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#a18455]">ELARVYN / TRANSACTION CONTROL</p>
          <h1 className="mt-2 font-serif text-3xl">Payment Verification</h1>
          <p className="mt-2 text-sm text-[#827666]">Review customer payment submissions and transaction references.</p>
        </div>
        <a href="/admin" className="inline-flex items-center justify-center gap-2 bg-[#b58b48] px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-all duration-300 hover:bg-[#a18455]">
        ← Back to Dashboard</a>
      </header>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</div>}

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["Pending", pending],
          ["Approved", approved],
          ["Rejected", rejected],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#e8dfd1] bg-white p-5 shadow-sm">
            <p className="text-xs text-[#827666]">{label}</p>
            <p className="mt-2 font-serif text-3xl">{value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[#e8dfd1] bg-white p-5 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <input className={input} value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search order, UTR or payment ID..." />
          <select className={input} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select className={input} value={method} onChange={e => setMethod(e.target.value)}>
            <option value="all">All payment methods</option>
            <option value="upi">UPI</option>
            <option value="phonepe">PhonePe</option>
            <option value="gpay">Google Pay</option>
            <option value="paytm">Paytm</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="online">Online</option>
          </select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#e8dfd1] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#eee7dc] p-5">
          <h2 className="font-serif text-xl">Payment Submissions</h2>
          <button onClick={loadPayments} className="text-xs font-semibold text-[#a18455]">↻ Refresh</button>
        </div>

        {loading ? <p className="p-8 text-sm text-[#827666]">Loading payments...</p> : payments.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#827666]">No payment records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#faf8f4] text-[10px] uppercase tracking-wider text-[#827666]">
                <tr>
                  <th className="p-4">Payment / Order</th>
                  <th className="p-4">Method</th>
                  <th className="p-4">UTR / Reference</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(payment => (
                  <tr key={payment.id} className="border-t border-[#f0ebe3]">
                    <td className="p-4">
                      <p className="font-semibold">#{payment.id}</p>
                      <p className="mt-1 text-xs text-[#827666]">{payment.order_number || `Order ${payment.order_id}`}</p>
                    </td>
                    <td className="p-4 text-xs capitalize">{payment.payment_method.replace("_", " ")}</td>
                    <td className="p-4 text-xs">{payment.transaction_reference}</td>
                    <td className="p-4 font-semibold">₹{Number(payment.amount).toLocaleString("en-IN")}</td>
                    <td className="p-4">
                      <span className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                        payment.status === "approved" ? "bg-green-50 text-green-700" :
                        payment.status === "rejected" ? "bg-red-50 text-red-700" :
                        "bg-amber-50 text-amber-700"
                      }`}>{payment.status}</span>
                    </td>
                    <td className="p-4 text-xs text-[#827666]">{new Date(payment.created_at).toLocaleDateString("en-IN")}</td>
                    <td className="p-4">
                      <button onClick={() => openDetails(payment)} className="text-xs font-semibold text-[#a18455] underline">Review</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
          onClick={() => setSelected(null)}>
          <div className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#a18455]">PAYMENT REVIEW</p>
                <h2 className="mt-2 font-serif text-2xl">Payment #{selected.id}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="text-xl text-[#827666]">×</button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-[#faf8f4] p-4 text-sm">
              <div><p className="text-xs text-[#827666]">Order</p><p className="mt-1 font-semibold">{selected.order_number || selected.order_id}</p></div>
              <div><p className="text-xs text-[#827666]">Amount</p><p className="mt-1 font-semibold">₹{Number(selected.amount).toLocaleString("en-IN")}</p></div>
              <div><p className="text-xs text-[#827666]">Method</p><p className="mt-1 font-semibold capitalize">{selected.payment_method}</p></div>
              <div><p className="text-xs text-[#827666]">Status</p><p className="mt-1 font-semibold capitalize">{selected.status}</p></div>
              <div className="col-span-2"><p className="text-xs text-[#827666]">Transaction Reference / UTR</p><p className="mt-1 break-all font-semibold">{selected.transaction_reference}</p></div>
            </div>

            <div className="mt-5">
              <h3 className="text-sm font-semibold">Customer Payment Proof</h3>
              {proof ? (
                <img src={proof} alt="Payment proof" className="mt-3 max-h-72 w-full rounded-xl border border-[#eee7dc] object-contain" />
              ) : (
                <p className="mt-3 rounded-xl bg-[#faf8f4] p-5 text-xs text-[#827666]">No proof image available for this submission.</p>
              )}
            </div>

            {selected.status === "pending" && (
              <>
                <label className="mt-5 block text-xs font-semibold">
                  Rejection Reason (required only for rejection)
                  <textarea value={reviewNote} onChange={e => setReviewNote(e.target.value)}
                    className={`${input} mt-2 min-h-24 w-full`}
                    placeholder="Enter the reason if rejecting this payment..." />
                </label>

                <p className="mt-3 text-[11px] leading-5 text-[#827666]">
                  Important: Approve only after independently checking the transaction in the merchant or bank account. This admin action does not automatically verify bank settlement.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button disabled={working} onClick={() => review("approve")} className={button}>
                    {working ? "Processing..." : "Approve Payment"}
                  </button>
                  <button disabled={working} onClick={() => review("reject")}
                    className="rounded-xl border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-600 disabled:opacity-50">
                    Reject Payment
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

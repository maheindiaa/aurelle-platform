
"use client";

import { useEffect, useState } from "react";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

type UpiDetails = {
  upi_id?: string;
  merchant_name?: string;
  instructions?: string;
  qr?: {
    id?: number;
    title?: string;
    image_url?: string;
  } | null;
};

type Props = {
  orderNumber: string;
  amount: number;
};

export default function UpiPaymentPanel({
  orderNumber,
  amount,
}: Props) {
  const [details, setDetails] = useState<UpiDetails | null>(null);
  const [payerName, setPayerName] = useState("");
  const [phone, setPhone] = useState("");
  const [utr, setUtr] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    async function loadUpiDetails() {
      try {
        const response = await fetch(
          `${API_URL}/api/payment/upi-details`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
          throw new Error(
            result.message || "Unable to load UPI details."
          );
        }

        setDetails(result.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load UPI details."
        );
      } finally {
        setLoading(false);
      }
    }

    loadUpiDetails();
  }, []);

  const qrImage = details?.qr?.image_url
    ? details.qr.image_url
    : details?.qr?.id
      ? `${API_URL}/api/payment/qr-image/${details.qr.id}`
      : null;

  async function submitPayment() {
    setError("");

    if (!payerName.trim()) {
      setError("Please enter the name used for payment.");
      return;
    }

    if (!phone.trim()) {
      setError("Please enter your registered phone number.");
      return;
    }

    if (!utr.trim()) {
      setError("Please enter your UTR / transaction reference.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(
        `${API_URL}/api/payment/submit-utr`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            order_number: orderNumber,
            phone: phone.trim(),
            transaction_reference: utr.trim(),
            amount: Number(amount),
            payer_name: payerName.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(
          result.message || "Unable to submit payment details."
        );
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Payment submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="mt-5 border border-[#d8c7a2] bg-[#fbf8f1] p-5 text-center">
        <h3 className="font-serif text-xl text-[#24211d]">
          Payment Submitted
        </h3>

        <p className="mt-2 text-sm text-[#777067]">
          Your transaction reference has been submitted
          successfully.
        </p>

        <p className="mt-3 text-sm font-medium text-[#9b8053]">
          Payment Status: Pending Admin Verification
        </p>

        <p className="mt-2 text-xs text-[#777067]">
          Your order will be marked as paid after verification.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mt-5 border border-[#e5dfd4] p-5 text-center text-sm text-[#777067]">
        Loading UPI payment details...
      </div>
    );
  }

  return (
    <section className="mt-5 border border-[#e5dfd4] bg-[#fbf8f1] p-5">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-[#9b8053]">
          ELARVYN Secure Payment
        </p>

        <h3 className="mt-2 font-serif text-2xl text-[#24211d]">
          Pay via UPI
        </h3>

        <p className="mt-2 text-sm text-[#777067]">
          Scan the QR code using any UPI app
        </p>
      </div>

      {qrImage ? (
        <div className="mx-auto mt-5 flex max-w-[230px] justify-center border border-[#e5dfd4] bg-white p-3">
          <img
            src={qrImage}
            alt="ELARVYN UPI payment QR code"
            className="h-auto w-full object-contain"
          />
        </div>
      ) : (
        <p className="mt-4 text-center text-sm text-red-700">
          UPI QR code is not configured by admin.
        </p>
      )}

      <div className="mt-5 border-y border-[#e5dfd4] py-4 text-center">
        <p className="text-xs text-[#777067]">
          Payable Amount
        </p>

        <p className="mt-1 text-2xl font-medium text-[#9b8053]">
          ₹{Number(amount).toLocaleString("en-IN")}
        </p>

        {details?.merchant_name && (
          <p className="mt-2 text-sm text-[#777067]">
            {details.merchant_name}
          </p>
        )}

        {details?.upi_id && (
          <div className="mt-3">
            <p className="text-xs text-[#777067]">UPI ID</p>
            <p className="mt-1 break-all text-sm font-medium text-[#24211d]">
              {details.upi_id}
            </p>
          </div>
        )}
      </div>

      {details?.instructions && (
        <p className="mt-4 text-sm leading-6 text-[#777067]">
          {details.instructions}
        </p>
      )}

      <div className="mt-5 space-y-3">
        <div>
          <label className="mb-1 block text-xs text-[#777067]">
            Name used for payment
          </label>
          <input
            value={payerName}
            onChange={(e) => setPayerName(e.target.value)}
            placeholder="Enter payer name"
            className="w-full border border-[#dcd3c5] bg-white px-3 py-3 text-sm outline-none focus:border-[#9b8053]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-[#777067]">
            Phone number
          </label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            placeholder="Phone number used in checkout"
            className="w-full border border-[#dcd3c5] bg-white px-3 py-3 text-sm outline-none focus:border-[#9b8053]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-[#777067]">
            UTR / Transaction Reference
          </label>
          <input
            value={utr}
            onChange={(e) => setUtr(e.target.value)}
            placeholder="Enter UTR / transaction ID"
            className="w-full border border-[#dcd3c5] bg-white px-3 py-3 text-sm outline-none focus:border-[#9b8053]"
          />
        </div>
      </div>

      {error && (
        <p className="mt-3 border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={submitPayment}
        disabled={submitting || !qrImage}
        className="mt-5 w-full bg-[#171310] px-5 py-4 text-xs font-medium uppercase tracking-[0.15em] text-white transition hover:bg-[#9b8053] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting
          ? "Submitting..."
          : "Submit Payment Details"}
      </button>

      <p className="mt-3 text-center text-xs leading-5 text-[#777067]">
        Please pay the exact amount and submit the correct
        transaction reference. Admin will verify your payment.
      </p>
    </section>
  );
}

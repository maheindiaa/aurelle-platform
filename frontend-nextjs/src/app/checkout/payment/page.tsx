"use client";

import { useEffect, useState } from "react";

export default function CheckoutPaymentPage() {
  const [addressId, setAddressId] = useState("");
  const [delivery, setDelivery] = useState("standard");
  const [payment, setPayment] = useState("cod");
  useEffect(() => {
    setAddressId(sessionStorage.getItem("elarvyn_checkout_address_id") || "");
    setDelivery(sessionStorage.getItem("elarvyn_checkout_delivery") || "standard");
  }, []);
  const methods = [
    { id: "cod", title: "Cash on Delivery (COD)", note: "Pay at your doorstep, if available for your PIN code." },
    { id: "upi", title: "UPI / QR Code", note: "UPI payment integration will be enabled by the payment gateway." },
    { id: "card", title: "Credit / Debit Card", note: "Secure card payment through the configured gateway." },
    { id: "netbanking", title: "Net Banking", note: "Available through the configured payment gateway." },
  ];
  return <main className="min-h-screen bg-[#f8f6f1] px-4 py-8 text-[#24211d]"><div className="mx-auto max-w-3xl"><p className="text-xs uppercase tracking-[0.25em] text-[#9b8053]">ELARVYN · Checkout</p><h1 className="mt-2 text-xl font-medium sm:text-2xl">Payment</h1><p className="mt-2 text-sm text-[#777067]">Choose a payment method to continue.</p><section className="mt-7 border border-[#e5dfd4] bg-white p-5 sm:p-6"><h2 className="text-base font-medium">Payment Method</h2><div className="mt-4 space-y-3">{methods.map((method) => <label key={method.id} className={`flex cursor-pointer gap-3 border p-4 ${payment === method.id ? "border-[#9b8053] bg-[#fcf8f2]" : "border-[#e5dfd4]"}`}><input type="radio" name="payment" checked={payment === method.id} onChange={() => setPayment(method.id)} className="mt-1 accent-[#9b8053]"/><span><span className="block text-sm font-medium">{method.title}</span><span className="mt-1 block text-xs leading-5 text-[#777067]">{method.note}</span></span></label>)}</div><p className="mt-4 text-xs text-[#777067]">Delivery choice: {delivery === "express" ? "Express" : "Standard"}. Address reference: {addressId || "not selected"}.</p><button type="button" onClick={() => alert("Next: connect this button to your CI4 order creation and payment gateway API.")} className="mt-5 w-full bg-[#24211d] px-5 py-3.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-[#9b8053]">Confirm Payment Method</button></section><button type="button" onClick={() => window.location.href = "/checkout"} className="mt-4 text-xs text-[#9b8053] hover:underline">← Back to delivery details</button></div></main>;
}

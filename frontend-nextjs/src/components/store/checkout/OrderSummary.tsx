"use client";

type Props = {
  itemCount?: number;
  subtotal?: number;
  discount?: number;
  deliveryCharge?: number;
  onContinue: () => void;
  disabled?: boolean;
};

const money = (amount: number) => `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function OrderSummary({ itemCount = 0, subtotal = 0, discount = 0, deliveryCharge = 0, onContinue, disabled = false }: Props) {
  const total = Math.max(0, subtotal - discount + deliveryCharge);
  return (
    <aside className="h-fit border border-[#e5dfd4] bg-white p-5 sm:p-6 lg:sticky lg:top-6">
      <h2 className="text-base font-medium">Order Summary ({itemCount} {itemCount === 1 ? "item" : "items"})</h2>
      <div className="mt-5 space-y-3 border-t border-[#e5dfd4] pt-4 text-sm">
        <div className="flex justify-between gap-3"><span className="text-[#777067]">Subtotal</span><span>{money(subtotal)}</span></div>
        <div className="flex justify-between gap-3"><span className="text-[#777067]">Promotional Savings</span><span className="text-green-700">−{money(discount)}</span></div>
        <div className="flex justify-between gap-3"><span className="text-[#777067]">Delivery / Shipping</span><span>{deliveryCharge === 0 ? "FREE" : money(deliveryCharge)}</span></div>
      </div>
      <div className="mt-4 flex justify-between border-t border-[#e5dfd4] pt-4 text-sm font-medium"><span>Total Payable</span><span className="text-base text-[#9b8053]">{money(total)}</span></div>
      <button type="button" disabled={disabled} onClick={onContinue} className="mt-5 w-full bg-[#24211d] px-5 py-3.5 text-xs font-medium uppercase tracking-[0.12em] text-white transition hover:bg-[#9b8053] disabled:cursor-not-allowed disabled:opacity-40">Continue to Payment</button>
      <p className="mt-4 text-center text-xs leading-5 text-[#777067]">Secure checkout · Carefully packed · Made to be treasured</p>
    </aside>
  );
}

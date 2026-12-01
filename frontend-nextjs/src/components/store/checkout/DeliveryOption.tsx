
"use client";

import type { DeliveryOptionValue } from "./checkout-types";

type Props = {
  value: DeliveryOptionValue;
  onChange: (value: DeliveryOptionValue) => void;
};

export default function DeliveryOption({ value, onChange }: Props) {
  const options: {
    value: DeliveryOptionValue;
    title: string;
    detail: string;
    price: string;
  }[] = [
    {
      value: "standard",
      title: "Standard Delivery",
      detail: "Estimated delivery in 3–5 business days",
      price: "FREE",
    },
    {
      value: "express",
      title: "Express Delivery",
      detail: "Estimated delivery in 1–2 business days",
      price: "Additional charge",
    },
  ];

  return (
    <div>
      <div className="mb-5 flex items-center gap-3 border-b border-[#eee9e1] pb-3">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#9b8053] text-xs text-white">
          3
        </span>

        <h2 className="text-base font-medium">
          Delivery Option
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex cursor-pointer gap-3 border p-4 transition ${
              value === option.value
                ? "border-[#9b8053] bg-[#fcf8f2]"
                : "border-[#e5dfd4] hover:border-[#cbb58f]"
            }`}
          >
            <input
              type="radio"
              name="checkout-delivery"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-1 accent-[#9b8053]"
            />

            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {option.title}

                <span className="text-xs text-[#9b8053]">
                  {option.price}
                </span>
              </span>

              <span className="mt-1 block text-xs leading-5 text-[#777067]">
                {option.detail}
              </span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

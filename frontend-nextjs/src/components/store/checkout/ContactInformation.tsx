"use client";

import type { ContactDetails } from "./checkout-types";

type Props = {
  value: ContactDetails;
  onChange: (value: ContactDetails) => void;
};

export default function ContactInformation({ value, onChange }: Props) {
  function update(field: keyof ContactDetails, next: string) {
    onChange({ ...value, [field]: next });
  }

  const inputClass =
    "w-full rounded-sm border border-[#d8d0c3] bg-white px-3 py-2.5 text-sm text-[#24211d] outline-none transition focus:border-[#b99a65]";

  const labelClass = "mb-1.5 block text-xs text-[#777067]";

  return (
    <section className="border border-[#e5dfd4] bg-white p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3 border-b border-[#eee9e1] pb-3">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#9b8053] text-xs text-white">
          1
        </span>

        <h2 className="text-base font-medium">
          Contact Information
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className={labelClass}>Full Name *</span>
          <input
            required
            autoComplete="name"
            value={value.fullName}
            onChange={(e) => update("fullName", e.target.value)}
            className={inputClass}
          />
        </label>

        <label>
          <span className={labelClass}>Mobile Number *</span>
          <input
            required
            type="tel"
            autoComplete="tel"
            value={value.phone}
            onChange={(e) => update("phone", e.target.value)}
            className={inputClass}
          />
        </label>

        <label>
          <span className={labelClass}>Email Address *</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={value.email}
            onChange={(e) => update("email", e.target.value)}
            className={inputClass}
          />
        </label>
      </div>
    </section>
  );
}

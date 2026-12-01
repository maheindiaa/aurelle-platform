"use client";

import { useEffect, useState } from "react";
import type { Address } from "./checkout-types";

type Props = {
  selectedAddress: Address | null;
  onSelect: (address: Address | null) => void;
};

const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const inputClass =
  "w-full rounded-sm border border-[#d8d0c3] bg-white px-3 py-2.5 text-sm text-[#24211d] outline-none focus:border-[#b99a65]";

const labelClass = "mb-1.5 block text-xs text-[#777067]";

const emptyForm = {
  full_name: "",
  phone: "",
  address_line_1: "",
  address_line_2: "",
  landmark: "",
  city: "",
  state: "",
  postal_code: "",
  address_type: "Home" as Address["address_type"],
};

function normalizeAddress(raw: any): Address {
  return {
    ...raw,
    address_line_1: raw.address_line_1 ?? raw.house ?? "",
    address_line_2: raw.address_line_2 ?? raw.street ?? "",
    postal_code: raw.postal_code ?? raw.pincode ?? "",
    address_type: raw.address_type === "Work" ? "Office" : raw.address_type,
  } as Address;
}

function extractAddressList(result: any): Address[] {
  const rawList = Array.isArray(result.addresses)
    ? result.addresses
    : Array.isArray(result.data)
    ? result.data
    : Array.isArray(result.data?.addresses)
    ? result.data.addresses
    : [];

  return rawList.map(normalizeAddress);
}

export default function DeliveryAddress({
  selectedAddress,
  onSelect,
}: Props) {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadAddresses() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/customer/addresses`, {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to load addresses.");
      }

      const list = extractAddressList(result);
      setAddresses(list);

      if (!selectedAddress) {
        const defaultAddress = list.find((item) => item.is_default);

        if (defaultAddress) {
          onSelect(defaultAddress);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load saved addresses."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAddresses();
    // Load saved addresses when checkout opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setFormOpen(true);
    setDropdownOpen(false);
    setError("");
  }

  function startEdit(address: Address) {
    setForm({
      full_name: address.full_name,
      phone: address.phone,
      address_line_1: address.address_line_1,
      address_line_2: address.address_line_2 || "",
      landmark: address.landmark || "",
      city: address.city,
      state: address.state,
      postal_code: address.postal_code,
      address_type: address.address_type,
    });

    setEditingId(address.id);
    setFormOpen(true);
    setDropdownOpen(false);
    setError("");
  }

  async function saveAddress() {
    if (
      !form.full_name.trim() ||
      !form.phone.trim() ||
      !form.address_line_1.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postal_code.trim()
    ) {
      setError("Please complete all required address fields.");
      return;
    }

    setSaving(true);
    setError("");

    const isEditing = editingId !== null;

    try {
      const url = isEditing
        ? `${API}/api/customer/addresses/${editingId}`
        : `${API}/api/customer/addresses`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          address_type: form.address_type === "Office" ? "Work" : form.address_type,
          // Send both frontend and backend naming variants for compatibility.
          address_line_1: form.address_line_1.trim(),
          address_line_2: form.address_line_2.trim(),
          postal_code: form.postal_code.trim(),
          house: form.address_line_1.trim(),
          street: form.address_line_2.trim(),
          landmark: form.landmark.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.postal_code.trim(),
          country: "India",
        }),
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        const validationErrors = result.errors
          ? Object.values(result.errors).join(" ")
          : "";
        throw new Error(
          validationErrors || result.message || "Unable to save address."
        );
      }

      const savedAddress: Address | undefined = result.address
        ? normalizeAddress(result.address)
        : result.data?.address
        ? normalizeAddress(result.data.address)
        : result.data
        ? normalizeAddress(result.data)
        : undefined;

      await loadAddresses();

      if (savedAddress?.id) {
        onSelect(savedAddress);
      } else {
        const refreshed = await fetch(`${API}/api/customer/addresses`, {
          credentials: "include",
        });
        const refreshedResult = await refreshed.json();

        const refreshedList = extractAddressList(refreshedResult);
        setAddresses(refreshedList);

        if (isEditing) {
          const updated = refreshedList.find(
            (item) => item.id === editingId
          );
          if (updated) onSelect(updated);
        } else {
          const newest = refreshedList[refreshedList.length - 1];
          if (newest) onSelect(newest);
        }
      }

      setFormOpen(false);
      setEditingId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save address."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteAddress(address: Address) {
    const confirmed = window.confirm(
      `Delete address for ${address.full_name}?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API}/api/customer/addresses/${address.id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to delete address.");
      }

      if (selectedAddress?.id === address.id) {
        onSelect(null);
      }

      await loadAddresses();
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Unable to delete address."
      );
    }
  }

  function chooseAddress(address: Address) {
    onSelect(address);
    setDropdownOpen(false);
    setFormOpen(false);
  }

  return (
    <div>
      <div className="mb-5 flex items-center gap-3 border-b border-[#eee9e1] pb-3">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#9b8053] text-xs text-white">
          2
        </span>
        <h2 className="text-base font-medium">Delivery Address</h2>
      </div>

      {loading ? (
        <p className="text-sm text-[#777067]">Loading saved addresses...</p>
      ) : (
        <>
          {selectedAddress && !formOpen && (
            <div className="mb-4 border border-[#d8d0c3] bg-[#fcfbf8] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">
                    {selectedAddress.full_name}
                  </p>
                  <p className="mt-1 text-xs text-[#777067]">
                    {selectedAddress.address_type} · {selectedAddress.phone}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDropdownOpen((open) => !open)}
                  className="text-xs text-[#9b8053] underline underline-offset-4"
                >
                  Change
                </button>
              </div>

              <p className="mt-3 text-sm leading-6 text-[#514b43]">
                {selectedAddress.address_line_1}
                {selectedAddress.address_line_2
                  ? `, ${selectedAddress.address_line_2}`
                  : ""}
                {selectedAddress.landmark
                  ? `, ${selectedAddress.landmark}`
                  : ""}
                <br />
                {selectedAddress.city}, {selectedAddress.state}{" "}
                {selectedAddress.postal_code}
              </p>

              <div className="mt-3 flex gap-4">
                <button
                  type="button"
                  onClick={() => startEdit(selectedAddress)}
                  className="text-xs text-[#9b8053] underline underline-offset-4"
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => deleteAddress(selectedAddress)}
                  className="text-xs text-[#777067] underline underline-offset-4"
                >
                  Delete
                </button>
              </div>
            </div>
          )}

          {(dropdownOpen || !selectedAddress) && !formOpen && (
            <div className="mb-4 space-y-2">
              {addresses.map((address) => (
                <button
                  key={address.id}
                  type="button"
                  onClick={() => chooseAddress(address)}
                  className={`w-full border p-3 text-left transition ${
                    selectedAddress?.id === address.id
                      ? "border-[#9b8053] bg-[#fcfbf8]"
                      : "border-[#e5dfd4] hover:border-[#b99a65]"
                  }`}
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-sm font-medium">
                      {address.full_name}
                    </span>
                    <span className="text-xs text-[#777067]">
                      {address.address_type}
                      {address.is_default ? " · Default" : ""}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[#777067]">
                    {address.phone} · {address.city} · {address.postal_code}
                  </p>
                </button>
              ))}

              {addresses.length === 0 && (
                <p className="text-sm text-[#777067]">
                  No saved addresses yet.
                </p>
              )}
            </div>
          )}

          {!formOpen && (
            <button
              type="button"
              onClick={startAdd}
              className="text-sm text-[#9b8053] underline underline-offset-4"
            >
              + Add a new address
            </button>
          )}

          {formOpen && (
            <div className="mt-3 border border-[#e5dfd4] p-4">
              <h3 className="mb-4 text-sm font-medium">
                {editingId ? "Edit Address" : "Add New Address"}
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className={labelClass}>Full Name *</span>
                  <input
                    className={inputClass}
                    value={form.full_name}
                    onChange={(e) =>
                      setForm({ ...form, full_name: e.target.value })
                    }
                  />
                </label>

                <label>
                  <span className={labelClass}>Mobile Number *</span>
                  <input
                    className={inputClass}
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                  />
                </label>

                <label>
                  <span className={labelClass}>Address Type</span>
                  <select
                    className={inputClass}
                    value={form.address_type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        address_type: e.target.value as Address["address_type"],
                      })
                    }
                  >
                    <option value="Home">Home</option>
                    <option value="Office">Office</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label className="sm:col-span-2">
                  <span className={labelClass}>Address Line 1 *</span>
                  <input
                    className={inputClass}
                    value={form.address_line_1}
                    onChange={(e) =>
                      setForm({ ...form, address_line_1: e.target.value })
                    }
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className={labelClass}>Address Line 2</span>
                  <input
                    className={inputClass}
                    value={form.address_line_2}
                    onChange={(e) =>
                      setForm({ ...form, address_line_2: e.target.value })
                    }
                  />
                </label>

                <label className="sm:col-span-2">
                  <span className={labelClass}>Landmark</span>
                  <input
                    className={inputClass}
                    value={form.landmark}
                    onChange={(e) =>
                      setForm({ ...form, landmark: e.target.value })
                    }
                  />
                </label>

                <label>
                  <span className={labelClass}>City *</span>
                  <input
                    className={inputClass}
                    value={form.city}
                    onChange={(e) =>
                      setForm({ ...form, city: e.target.value })
                    }
                  />
                </label>

                <label>
                  <span className={labelClass}>State *</span>
                  <input
                    className={inputClass}
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value })
                    }
                  />
                </label>

                <label>
                  <span className={labelClass}>PIN Code *</span>
                  <input
                    className={inputClass}
                    maxLength={6}
                    value={form.postal_code}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        postal_code: e.target.value.replace(/\D/g, ""),
                      })
                    }
                  />
                </label>
              </div>

              {error && (
                <p className="mt-3 text-xs text-red-700">{error}</p>
              )}

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={saveAddress}
                  className="bg-[#24211d] px-5 py-2.5 text-xs text-white transition hover:bg-[#4b4134] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Address"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setEditingId(null);
                    setError("");
                  }}
                  className="border border-[#d8d0c3] px-5 py-2.5 text-xs text-[#514b43]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {error && !formOpen && (
            <p className="mt-3 text-xs text-red-700">{error}</p>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AccountPageLayout from "@/app/account/AccountPageLayout";
import { customerApi } from "@/lib/customer-api";

type Address = {
  id: number;
  full_name: string;
  phone: string;
  address_type: "Home" | "Work" | "Other";
  house: string;
  street: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  is_default: number;
};

const emptyForm = {
  full_name: "",
  phone: "",
  address_type: "Home",
  house: "",
  street: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
};

export default function AddressesPage() {
  const router = useRouter();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [makeDefault, setMakeDefault] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadAddresses = useCallback(async () => {
    try {
      setLoading(true);

      const result = await customerApi.addresses();

      if (!result.success) {
        throw new Error(result.message || "Unable to load addresses.");
      }

      setAddresses((result.addresses as Address[]) || []);
    } catch {
      router.replace("/login?redirect=/account/addresses");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const openAddForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setMakeDefault(addresses.length === 0);
    setShowForm(true);
    setMessage("");
    setError("");
  };

  const openEditForm = (address: Address) => {
    setForm({
      full_name: address.full_name,
      phone: address.phone,
      address_type: address.address_type,
      house: address.house,
      street: address.street,
      landmark: address.landmark || "",
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      country: address.country,
    });

    setEditingId(address.id);
    setMakeDefault(Boolean(address.is_default));
    setShowForm(true);
    setMessage("");
    setError("");
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!/^[0-9+\-\s()]{7,25}$/.test(form.phone.trim())) {
      setError("Please enter a valid mobile number.");
      return;
    }

    if (!/^[A-Za-z0-9 -]{3,12}$/.test(form.pincode.trim())) {
      setError("Please enter a valid PIN code.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        house: form.house.trim(),
        street: form.street.trim(),
        landmark: form.landmark.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        country: form.country.trim(),
        is_default: makeDefault,
      };

      const result = editingId
        ? await customerApi.updateAddress(editingId, payload)
        : await customerApi.addAddress(payload);

      if (!result.success) {
        throw new Error(result.message || "Unable to save address.");
      }

      setMessage(result.message || "Address saved successfully.");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this address?")) {
      return;
    }

    try {
      setActionId(id);
      setError("");
      setMessage("");

      const result = await customerApi.deleteAddress(id);

      if (!result.success) {
        throw new Error(result.message || "Unable to delete address.");
      }

      setMessage(result.message || "Address deleted successfully.");
      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete address."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDefault = async (id: number) => {
    try {
      setActionId(id);
      setError("");
      setMessage("");

      const result = await customerApi.setDefaultAddress(id);

      if (!result.success) {
        throw new Error(result.message || "Unable to update default address.");
      }

      setMessage(result.message || "Default address updated.");
      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setActionId(null);
    }
  };

  const updateField = (key: keyof typeof emptyForm, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const fields: {
    key: keyof typeof emptyForm;
    label: string;
    required?: boolean;
  }[] = [
    { key: "full_name", label: "Full Name" },
    { key: "phone", label: "Mobile Number" },
    { key: "house", label: "House / Flat / Building" },
    { key: "street", label: "Street / Area" },
    { key: "landmark", label: "Landmark (Optional)", required: false },
    { key: "city", label: "City" },
    { key: "state", label: "State" },
    { key: "pincode", label: "PIN Code" },
    { key: "country", label: "Country" },
  ];

  return (
    <AccountPageLayout
      title="Saved Addresses"
      subtitle="Manage your delivery destinations."
      actions={
        <button
          type="button"
          onClick={openAddForm}
          disabled={addresses.length >= 8}
          className="bg-[#211b16] px-5 py-3 text-[10px] uppercase tracking-[0.16em] text-[#f3e8d5] transition hover:bg-[#a17d4b] disabled:cursor-not-allowed disabled:opacity-40"
        >
          + Add New Address
        </button>
      }
    >
      {message && (
        <p
          role="status"
          className="mb-5 border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          {message}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mb-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {showForm && (
        <section className="mb-8 border border-[#e5ded2] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 border-b border-[#eee7dc] pb-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#a17d4b]">
              DELIVERY DETAILS
            </p>

            <h2 className="mt-2 font-serif text-2xl text-[#211b16]">
              {editingId ? "Edit Address" : "Add New Address"}
            </h2>
          </div>

          <form onSubmit={handleSave} className="grid gap-5 sm:grid-cols-2">
            {fields.map((field) => (
              <label key={field.key} className="block">
                <span className="mb-2 block text-[10px] uppercase tracking-widest text-[#81776b]">
                  {field.label}
                </span>

                <input
                  required={field.required !== false}
                  value={form[field.key]}
                  maxLength={field.key === "pincode" ? 12 : 190}
                  onChange={(event) =>
                    updateField(field.key, event.target.value)
                  }
                  className="w-full border border-[#ded7cb] bg-[#fdfcf9] px-4 py-3 text-sm text-[#302820] outline-none transition focus:border-[#a17d4b]"
                />
              </label>
            ))}

            <label className="block">
              <span className="mb-2 block text-[10px] uppercase tracking-widest text-[#81776b]">
                Address Type
              </span>

              <select
                value={form.address_type}
                onChange={(event) =>
                  updateField("address_type", event.target.value)
                }
                className="w-full border border-[#ded7cb] bg-[#fdfcf9] px-4 py-3 text-sm text-[#302820] outline-none focus:border-[#a17d4b]"
              >
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="flex items-center gap-3 text-sm text-[#62594f] sm:col-span-2">
              <input
                type="checkbox"
                checked={makeDefault}
                onChange={(event) => setMakeDefault(event.target.checked)}
                className="h-4 w-4 accent-[#9a7544]"
              />
              Set as my default delivery address
            </label>

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="bg-[#211b16] px-7 py-3 text-[10px] uppercase tracking-widest text-[#f3e8d5] transition hover:bg-[#a17d4b] disabled:opacity-50"
              >
                {saving
                  ? "SAVING..."
                  : editingId
                    ? "UPDATE ADDRESS"
                    : "SAVE ADDRESS"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="border border-[#ded7cb] px-7 py-3 text-[10px] uppercase tracking-widest text-[#62594f] transition hover:border-[#a17d4b]"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-56 animate-pulse border border-[#e5ded2] bg-white"
            />
          ))}
        </div>
      ) : addresses.length === 0 ? (
        <section className="border border-[#e5ded2] bg-white px-6 py-16 text-center shadow-sm sm:py-20">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#dfd2bd] font-serif text-4xl text-[#b18b57]">
            ⌖
          </div>

          <p className="mt-7 text-[10px] uppercase tracking-[0.3em] text-[#a17d4b]">
            DELIVERY PREFERENCES
          </p>

          <h2 className="mt-3 font-serif text-3xl text-[#211b16]">
            No saved addresses
          </h2>

          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#70665b]">
            Add your preferred delivery address for a smoother checkout experience.
          </p>

          <button
            type="button"
            onClick={openAddForm}
            className="mt-8 bg-[#211b16] px-8 py-4 text-[10px] uppercase tracking-[0.2em] text-[#f3e8d5] transition hover:bg-[#a17d4b]"
          >
            Add Your First Address
          </button>
        </section>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {addresses.map((address) => (
            <article
              key={address.id}
              className="border border-[#e5ded2] bg-white p-6 shadow-sm transition hover:border-[#c9a875] sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="border border-[#e5ded2] px-3 py-1 text-[10px] uppercase tracking-widest text-[#9a7544]">
                  {address.address_type}
                </span>

                {Boolean(address.is_default) && (
                  <span className="text-[10px] uppercase tracking-widest text-green-700">
                    ✓ Default Address
                  </span>
                )}
              </div>

              <h3 className="mt-5 font-serif text-xl text-[#211b16]">
                {address.full_name}
              </h3>

              <p className="mt-2 text-sm leading-7 text-[#62594f]">
                {address.house}, {address.street}
                {address.landmark ? `, ${address.landmark}` : ""}
                <br />
                {address.city}, {address.state} - {address.pincode}
                <br />
                {address.country}
              </p>

              <p className="mt-3 text-sm text-[#70665b]">
                Mobile: {address.phone}
              </p>

              <div className="mt-6 flex flex-wrap gap-4 border-t border-[#eee8df] pt-5">
                <button
                  type="button"
                  onClick={() => openEditForm(address)}
                  className="text-[10px] uppercase tracking-widest text-[#9a7544] hover:underline"
                >
                  Edit
                </button>

                {!Boolean(address.is_default) && (
                  <button
                    type="button"
                    disabled={actionId === address.id}
                    onClick={() => handleDefault(address.id)}
                    className="text-[10px] uppercase tracking-widest text-[#62594f] hover:underline disabled:opacity-50"
                  >
                    Set Default
                  </button>
                )}

                <button
                  type="button"
                  disabled={actionId === address.id}
                  onClick={() => handleDelete(address.id)}
                  className="text-[10px] uppercase tracking-widest text-red-700 hover:underline disabled:opacity-50"
                >
                  {actionId === address.id ? "PLEASE WAIT..." : "Delete"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="mt-7 text-center text-xs text-[#81776b]">
        You can save up to 8 delivery addresses.
      </p>
    </AccountPageLayout>
  );
}

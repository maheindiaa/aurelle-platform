"use client";

import { useEffect, useState } from "react";

type Address = {
  id: number;
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  landmark?: string;
  city: string;
  state: string;
  postal_code: string;
  address_type: "Home" | "Office" | "Other";
  is_default: boolean;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const emptyAddress = {
  full_name: "",
  phone: "",
  address_line_1: "",
  address_line_2: "",
  landmark: "",
  city: "",
  state: "",
  postal_code: "",
  address_type: "Home" as "Home" | "Office" | "Other",
};

export default function CheckoutPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] =
    useState<Address | null>(null);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState(emptyAddress);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [deliveryOption, setDeliveryOption] =
    useState("standard");

  // Load saved customer addresses
  useEffect(() => {
    async function loadAddresses() {
      try {
        const response = await fetch(
          `${API_BASE}/api/customer/addresses`,
          {
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load addresses");
        }

        const result = await response.json();

        const addressList: Address[] =
          Array.isArray(result.data)
            ? result.data
            : Array.isArray(result)
            ? result
            : [];

        setAddresses(addressList);

        const defaultAddress =
          addressList.find((address) => address.is_default) ||
          addressList[0];

        if (defaultAddress) {
          setSelectedAddress(defaultAddress);
        }
      } catch (error) {
        console.error("Address loading error:", error);
      } finally {
        setLoading(false);
      }
    }

    loadAddresses();
  }, []);

  // Select address for this order
  function selectAddress(address: Address) {
    setSelectedAddress(address);
    setDropdownOpen(false);
    setMessage("");
  }

  // Open add address form
  function openAddForm() {
    setEditingId(null);
    setForm(emptyAddress);
    setFormOpen(true);
    setDropdownOpen(false);
    setMessage("");
  }

  // Open edit form
  function openEditForm(address: Address) {
    setEditingId(address.id);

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

    setFormOpen(true);
    setMessage("");
  }

  // Save new or edited address
  async function saveAddress(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const isEditing = editingId !== null;

      const url = isEditing
        ? `${API_BASE}/api/customer/addresses/${editingId}`
        : `${API_BASE}/api/customer/addresses`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Address could not be saved"
        );
      }

      const savedAddress: Address =
        result.data?.address || result.data;

      if (isEditing) {
        setAddresses((previous) =>
          previous.map((address) =>
            address.id === savedAddress.id
              ? savedAddress
              : address
          )
        );
      } else {
        setAddresses((previous) => [
          savedAddress,
          ...previous,
        ]);
      }

      // Newly saved address becomes selected
      setSelectedAddress(savedAddress);
      setFormOpen(false);
      setForm(emptyAddress);
      setEditingId(null);
      setMessage("Address saved successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete saved address
  async function deleteAddress(address: Address) {
    const confirmed = window.confirm(
      `Delete address for ${address.full_name}?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_BASE}/api/customer/addresses/${address.id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Address could not be deleted");
      }

      const remaining = addresses.filter(
        (item) => item.id !== address.id
      );

      setAddresses(remaining);

      if (selectedAddress?.id === address.id) {
        const nextAddress =
          remaining.find((item) => item.is_default) ||
          remaining[0] ||
          null;

        setSelectedAddress(nextAddress);
      }

      setMessage("Address deleted.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    }
  }

  function updateForm(
    field: keyof typeof emptyAddress,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  return (
    <main className="min-h-screen bg-[#f8f6f1] text-[#24211d]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">

        {/* Checkout heading */}
        <div className="mb-8 border-b border-[#e5dfd4] pb-5">
          <p className="mb-2 text-xs uppercase tracking-[0.25em] text-[#9b8053]">
            ELARVYN · Fine Jewellery House
          </p>

          <h1 className="text-xl font-medium tracking-wide sm:text-2xl">
            Secure Checkout
          </h1>

          <p className="mt-2 text-sm text-[#777067]">
            Your selected pieces, delivered with care.
          </p>
        </div>

        {/* Checkout steps */}
        <div className="mb-8 flex items-center gap-3 text-xs sm:text-sm">
          <span className="font-medium text-[#9b8053]">
            01 Delivery
          </span>

          <span className="h-px flex-1 bg-[#ded7ca]" />

          <span className="text-[#999187]">
            02 Payment
          </span>

          <span className="h-px flex-1 bg-[#ded7ca]" />

          <span className="text-[#999187]">
            03 Confirmation
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">

          {/* Left: Delivery details */}
          <section className="space-y-6">

            {/* Address section */}
            <div className="rounded-sm border border-[#e5dfd4] bg-white p-5 sm:p-7">

              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-[#9b8053]">
                    Step 01
                  </p>

                  <h2 className="mt-2 text-lg font-medium">
                    Delivery Address
                  </h2>
                </div>

                <span className="text-xs text-[#777067]">
                  {addresses.length} saved
                </span>
              </div>

              {loading ? (
                <p className="py-5 text-sm text-[#777067]">
                  Loading saved addresses...
                </p>
              ) : (
                <>
                  {/* Address dropdown */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setDropdownOpen(!dropdownOpen)
                      }
                      className="flex w-full items-center justify-between border border-[#d8d0c3] bg-[#fcfbf8] px-4 py-3 text-left transition hover:border-[#b99a65]"
                    >
                      <div>
                        <p className="text-xs text-[#8b8175]">
                          Deliver to
                        </p>

                        <p className="mt-1 text-sm font-medium">
                          {selectedAddress
                            ? `${selectedAddress.full_name} · ${selectedAddress.address_type}`
                            : "Select delivery address"}
                        </p>
                      </div>

                      <span className="text-sm text-[#9b8053]">
                        {dropdownOpen ? "−" : "+"}
                      </span>
                    </button>

                    {dropdownOpen && (
                      <div className="absolute z-20 mt-1 w-full border border-[#e5dfd4] bg-white shadow-lg">

                        {addresses.map((address) => (
                          <button
                            key={address.id}
                            type="button"
                            onClick={() =>
                              selectAddress(address)
                            }
                            className="block w-full border-b border-[#eee9e1] px-4 py-3 text-left transition hover:bg-[#f8f6f1]"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">
                                {address.full_name}
                              </span>

                              {address.is_default && (
                                <span className="text-xs text-[#9b8053]">
                                  Default
                                </span>
                              )}
                            </div>

                            <p className="mt-1 text-xs text-[#777067]">
                              {address.phone} · {address.address_type}
                            </p>

                            <p className="mt-1 text-xs text-[#999187]">
                              {address.city} · {address.postal_code}
                            </p>
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={openAddForm}
                          className="w-full px-4 py-3 text-left text-sm font-medium text-[#9b8053] transition hover:bg-[#f8f6f1]"
                        >
                          + Add New Address
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Selected address details */}
                  {selectedAddress && !formOpen && (
                    <div className="mt-5 border border-[#e5dfd4] bg-[#fcfbf8] p-4 sm:p-5">

                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-block border border-[#d8c7a8] px-2 py-1 text-xs text-[#9b8053]">
                            {selectedAddress.address_type}
                          </span>

                          <h3 className="mt-3 text-base font-medium">
                            {selectedAddress.full_name}
                          </h3>

                          <p className="mt-1 text-sm text-[#777067]">
                            {selectedAddress.phone}
                          </p>
                        </div>

                        {selectedAddress.is_default && (
                          <span className="text-xs text-[#9b8053]">
                            Default
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-sm leading-6 text-[#5f5951]">
                        <p>
                          {selectedAddress.address_line_1}
                        </p>

                        {selectedAddress.address_line_2 && (
                          <p>
                            {selectedAddress.address_line_2}
                          </p>
                        )}

                        {selectedAddress.landmark && (
                          <p>
                            Landmark: {selectedAddress.landmark}
                          </p>
                        )}

                        <p>
                          {selectedAddress.city},{" "}
                          {selectedAddress.state} -{" "}
                          {selectedAddress.postal_code}
                        </p>
                      </div>

                      <div className="mt-5 flex gap-5 border-t border-[#e5dfd4] pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            openEditForm(selectedAddress)
                          }
                          className="text-xs font-medium uppercase tracking-wider text-[#9b8053] hover:text-[#6f5630]"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            deleteAddress(selectedAddress)
                          }
                          className="text-xs font-medium uppercase tracking-wider text-[#8b5148] hover:text-[#5f3029]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Add/Edit address form */}
                  {formOpen && (
                    <form
                      onSubmit={saveAddress}
                      className="mt-5 border border-[#e5dfd4] bg-[#fcfbf8] p-4 sm:p-5"
                    >
                      <div className="mb-5 flex items-center justify-between">
                        <h3 className="text-base font-medium">
                          {editingId
                            ? "Edit Address"
                            : "Add New Address"}
                        </h3>

                        <button
                          type="button"
                          onClick={() => setFormOpen(false)}
                          className="text-sm text-[#777067] hover:text-[#24211d]"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">

                        {[
                          ["full_name", "Full Name"],
                          ["phone", "Mobile Number"],
                          ["address_line_1", "House / Flat / Building"],
                          ["address_line_2", "Street / Area / Locality"],
                          ["landmark", "Landmark"],
                          ["city", "City"],
                          ["state", "State"],
                          ["postal_code", "PIN Code"],
                        ].map(([field, label]) => (
                          <label
                            key={field}
                            className="block"
                          >
                            <span className="mb-2 block text-xs text-[#777067]">
                              {label}
                            </span>

                            <input
                              required={
                                field !== "landmark" &&
                                field !== "address_line_2"
                              }
                              value={
                                form[
                                  field as keyof typeof emptyAddress
                                ]
                              }
                              onChange={(event) =>
                                updateForm(
                                  field as keyof typeof emptyAddress,
                                  event.target.value
                                )
                              }
                              className="w-full border border-[#d8d0c3] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#b99a65]"
                            />
                          </label>
                        ))}

                        <label className="block sm:col-span-2">
                          <span className="mb-2 block text-xs text-[#777067]">
                            Address Type
                          </span>

                          <select
                            value={form.address_type}
                            onChange={(event) =>
                              updateForm(
                                "address_type",
                                event.target.value
                              )
                            }
                            className="w-full border border-[#d8d0c3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b99a65]"
                          >
                            <option value="Home">Home</option>
                            <option value="Office">Office</option>
                            <option value="Other">Other</option>
                          </select>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={saving}
                        className="mt-5 w-full bg-[#24211d] px-5 py-3 text-xs font-medium uppercase tracking-[0.15em] text-white transition hover:bg-[#9b8053] disabled:opacity-60"
                      >
                        {saving
                          ? "Saving..."
                          : editingId
                          ? "Update Address"
                          : "Save Address"}
                      </button>
                    </form>
                  )}

                  {!selectedAddress && !formOpen && (
                    <div className="mt-5 border border-dashed border-[#d8d0c3] p-6 text-center">
                      <p className="text-sm text-[#777067]">
                        No saved delivery address.
                      </p>

                      <button
                        type="button"
                        onClick={openAddForm}
                        className="mt-4 text-xs font-medium uppercase tracking-wider text-[#9b8053]"
                      >
                        + Add New Address
                      </button>
                    </div>
                  )}
                </>
              )}

              {message && (
                <p className="mt-4 text-xs text-[#777067]">
                  {message}
                </p>
              )}
            </div>

            {/* Delivery option */}
            <div className="border border-[#e5dfd4] bg-white p-5 sm:p-7">
              <p className="text-xs uppercase tracking-[0.18em] text-[#9b8053]">
                Step 02
              </p>

              <h2 className="mt-2 text-lg font-medium">
                Delivery Method
              </h2>

              <label className="mt-5 flex cursor-pointer items-center justify-between border border-[#d8d0c3] bg-[#fcfbf8] p-4">
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="delivery"
                    value="standard"
                    checked={deliveryOption === "standard"}
                    onChange={() =>
                      setDeliveryOption("standard")
                    }
                    className="mt-1 accent-[#9b8053]"
                  />

                  <div>
                    <p className="text-sm font-medium">
                      Standard Delivery
                    </p>

                    <p className="mt-1 text-xs text-[#777067]">
                      Delivery estimate will be confirmed at checkout.
                    </p>
                  </div>
                </div>

                <span className="text-xs text-[#9b8053]">
                  Free
                </span>
              </label>
            </div>
          </section>

          {/* Right: Order summary */}
          <aside className="h-fit border border-[#e5dfd4] bg-white p-5 sm:p-6 lg:sticky lg:top-6">
            <h2 className="text-lg font-medium">
              Order Summary
            </h2>

            <div className="mt-5 border-t border-[#e5dfd4] pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-[#777067]">
                  Subtotal
                </span>

                <span>—</span>
              </div>

              <div className="mt-3 flex justify-between text-sm">
                <span className="text-[#777067]">
                  Delivery
                </span>

                <span>Free</span>
              </div>
            </div>

            <div className="mt-5 flex justify-between border-t border-[#e5dfd4] pt-4">
              <span className="text-sm font-medium">
                Total
              </span>

              <span className="text-base font-medium">
                — 
              </span>
            </div>

            <button
              type="button"
              disabled={!selectedAddress}
              onClick={() =>
                (window.location.href = "/checkout/payment")
              }
              className="mt-6 w-full bg-[#24211d] px-5 py-3.5 text-xs font-medium uppercase tracking-[0.15em] text-white transition hover:bg-[#9b8053] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continue to Payment
            </button>

            <p className="mt-4 text-center text-xs leading-5 text-[#777067]">
              Secure checkout · Carefully packed · Made to be treasured
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Coupon = {
  id: number;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: string | number;
  minimum_order_amount: string | number;
  maximum_discount: string | number | null;
  usage_limit: number | null;
  usage_count: number;
  per_customer_limit: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: number;
};

type CouponForm = {
  code: string;
  description: string;
  discount_type: "percentage" | "fixed";
  discount_value: string;
  minimum_order_amount: string;
  maximum_discount: string;
  usage_limit: string;
  per_customer_limit: string;
  starts_at: string;
  expires_at: string;
  is_active: boolean;
};

const emptyForm: CouponForm = {
  code: "",
  description: "",
  discount_type: "percentage",
  discount_value: "",
  minimum_order_amount: "0",
  maximum_discount: "",
  usage_limit: "",
  per_customer_limit: "1",
  starts_at: "",
  expires_at: "",
  is_active: true,
};

function money(value: number | string) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function dateLabel(value: string | null) {
  if (!value) return "No expiry";
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<CouponForm>(emptyForm);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/admin/coupons`, {
        credentials: "include",
        headers: { Accept: "application/json" },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load coupons.");
      }

      setCoupons(data.coupons || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const stats = useMemo(() => {
    return {
      total: coupons.length,
      active: coupons.filter((c) => Number(c.is_active) === 1).length,
      inactive: coupons.filter((c) => Number(c.is_active) === 0).length,
      redemptions: coupons.reduce(
        (sum, c) => sum + Number(c.usage_count || 0),
        0
      ),
    };
  }, [coupons]);

  const filteredCoupons = useMemo(() => {
    return coupons.filter((coupon) => {
      const matchesSearch =
        coupon.code.toLowerCase().includes(search.toLowerCase()) ||
        (coupon.description || "").toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        (filter === "active" && Number(coupon.is_active) === 1) ||
        (filter === "inactive" && Number(coupon.is_active) === 0);

      return matchesSearch && matchesFilter;
    });
  }, [coupons, search, filter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(coupon: Coupon) {
    setEditing(coupon);
    setForm({
      code: coupon.code,
      description: coupon.description || "",
      discount_type: coupon.discount_type,
      discount_value: String(coupon.discount_value),
      minimum_order_amount: String(coupon.minimum_order_amount ?? 0),
      maximum_discount: coupon.maximum_discount == null
        ? ""
        : String(coupon.maximum_discount),
      usage_limit: coupon.usage_limit == null
        ? ""
        : String(coupon.usage_limit),
      per_customer_limit: String(coupon.per_customer_limit ?? 1),
      starts_at: coupon.starts_at?.replace(" ", "T").slice(0, 16) || "",
      expires_at: coupon.expires_at?.replace(" ", "T").slice(0, 16) || "",
      is_active: Number(coupon.is_active) === 1,
    });
    setError("");
    setModalOpen(true);
  }

  async function apiMutation(
    url: string,
    method: string,
    body: Record<string, unknown>
  ) {
    const csrfResponse = await fetch(`${API}/api/admin/csrf`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    });

    if (!csrfResponse.ok) {
      throw new Error("Unable to get security token. Please login again.");
    }

    const csrfData = await csrfResponse.json();
    const csrfHash = csrfData?.csrf?.hash;

    if (!csrfHash) throw new Error("Security token is missing.");

    const response = await fetch(url, {
      method,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-CSRF-TOKEN": csrfHash,
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  }

  async function saveCoupon(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...form,
      code: form.code.trim().toUpperCase(),
      discount_value: Number(form.discount_value),
      minimum_order_amount: Number(form.minimum_order_amount),
      maximum_discount: form.maximum_discount === ""
        ? null
        : Number(form.maximum_discount),
      usage_limit: form.usage_limit === ""
        ? null
        : Number(form.usage_limit),
      per_customer_limit: Number(form.per_customer_limit),
      starts_at: form.starts_at
        ? form.starts_at.replace("T", " ") + ":00"
        : null,
      expires_at: form.expires_at
        ? form.expires_at.replace("T", " ") + ":00"
        : null,
      is_active: form.is_active ? 1 : 0,
    };

    try {
      const result = await apiMutation(
        editing
          ? `${API}/api/admin/coupons/${editing.id}`
          : `${API}/api/admin/coupons`,
        editing ? "PUT" : "POST",
        payload
      );

      setModalOpen(false);
      setSuccess(result.message || "Coupon saved successfully.");
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(coupon: Coupon) {
    setError("");
    setSuccess("");

    try {
      const nextStatus = Number(coupon.is_active) === 1 ? 0 : 1;

      const result = await apiMutation(
        `${API}/api/admin/coupons/${coupon.id}/status`,
        "PATCH",
        { is_active: nextStatus }
      );

      setSuccess(result.message || "Coupon status updated.");
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    }
  }

  async function deleteCoupon(coupon: Coupon) {
    const confirmed = window.confirm(
      `Delete coupon "${coupon.code}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const result = await apiMutation(
        `${API}/api/admin/coupons/${coupon.id}`,
        "DELETE",
        {}
      );

      setSuccess(result.message || "Coupon deleted successfully.");
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete coupon.");
    }
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-[#e7dfd2] bg-white px-4 py-3 text-sm text-[#211a14] outline-none transition placeholder:text-[#aaa092] focus:border-[#b69763] focus:ring-2 focus:ring-[#b69763]/15";

  return (
    <div className="min-h-screen bg-[#f5f2ec] px-4 py-7 sm:px-7 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a18455]">
              ELARVYN · Administration
            </p>
            <h1 className="mt-3 font-serif text-3xl text-[#211a14] sm:text-4xl">
              Coupons
            </h1>
            <p className="mt-2 text-sm text-[#82776a]">
              Create and manage discount codes for your customers.
            </p>
          </div>

          <button
            onClick={openCreate}
            className="group inline-flex items-center justify-center gap-3 rounded-lg bg-[#211a14] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_5px_18px_rgba(33,26,20,0.16)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9b7746] hover:shadow-[0_9px_25px_rgba(155,119,70,0.25)] active:translate-y-0"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/50 transition-transform duration-300 group-hover:rotate-90">
              <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </span>
            Add Coupon
          </button>
        </div>

        {/* Alerts */}
        {error && !modalOpen && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
            <button onClick={() => setError("")}>✕</button>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {success}
            <button onClick={() => setSuccess("")}>✕</button>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-7 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[
            { label: "Total Coupons", value: stats.total, icon: "◇" },
            { label: "Active Coupons", value: stats.active, icon: "✓" },
            { label: "Inactive Coupons", value: stats.inactive, icon: "○" },
            { label: "Total Redemptions", value: stats.redemptions, icon: "↗" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-[#e8dfd0] bg-white p-5 shadow-[0_5px_25px_rgba(40,30,20,0.025)]">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[#82776a]">{item.label}</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f5efe3] text-lg text-[#9b7746]">
                  {item.icon}
                </span>
              </div>
              <p className="mt-4 font-serif text-3xl text-[#211a14]">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-[#e8dfd0] bg-white shadow-[0_8px_35px_rgba(40,30,20,0.04)]">

          <div className="flex flex-col gap-4 border-b border-[#eee8dd] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-serif text-xl text-[#211a14]">All Coupons</h2>
              <p className="mt-1 text-xs text-[#938779]">
                Manage your store discount campaigns.
              </p>
            </div>

            <button
              onClick={loadCoupons}
              className="rounded-lg border border-[#e7dfd2] px-4 py-2.5 text-xs font-semibold text-[#514333] transition hover:border-[#b69763] hover:bg-[#faf7f1]"
            >
              ↻ Refresh
            </button>
          </div>

          <div className="flex flex-col gap-3 border-b border-[#eee8dd] p-5 md:flex-row">
            <div className="relative flex-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9c8e7b]">⌕</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by coupon code or description..."
                className="w-full rounded-lg border border-[#e7dfd2] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#b69763]"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border border-[#e7dfd2] bg-white px-4 py-3 text-sm text-[#514333] outline-none focus:border-[#b69763]"
            >
              <option value="all">All Coupons</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-[#faf8f4]">
                <tr className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#918575]">
                  <th className="px-6 py-4">Coupon</th>
                  <th className="px-5 py-4">Discount</th>
                  <th className="px-5 py-4">Usage</th>
                  <th className="px-5 py-4">Expiry</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Quick Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f0ebe3]">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center text-sm text-[#918575]">
                      Loading coupons...
                    </td>
                  </tr>
                ) : filteredCoupons.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="font-serif text-xl text-[#514333]">
                        {search || filter !== "all" ? "No Matching Coupons" : "No Coupons Yet"}
                      </div>
                      <p className="mt-2 text-sm text-[#938779]">
                        {search || filter !== "all"
                          ? "Try changing your search or filter."
                          : "Create your first discount coupon to get started."}
                      </p>
                      {!search && filter === "all" && (
                        <button onClick={openCreate} className="mt-4 rounded-lg bg-[#211a14] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#9b7746]">
                          + Create Your First Coupon
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredCoupons.map((coupon) => (
                    <tr key={coupon.id} className="transition hover:bg-[#fdfbf7]">
                      <td className="px-6 py-5">
                        <p className="font-semibold tracking-wide text-[#30251a]">
                          {coupon.code}
                        </p>
                        <p className="mt-1 max-w-[220px] truncate text-xs text-[#938779]">
                          {coupon.description || "No description"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <p className="font-semibold text-[#725a37]">
                          {coupon.discount_type === "percentage"
                            ? `${coupon.discount_value}% OFF`
                            : `${money(coupon.discount_value)} OFF`}
                        </p>
                        <p className="mt-1 text-xs text-[#938779]">
                          Min. {money(coupon.minimum_order_amount)}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <p className="text-sm font-medium text-[#514333]">
                          {coupon.usage_count}
                          <span className="text-[#a69a89]">
                            {" / "}{coupon.usage_limit ?? "Unlimited"}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-[#938779]">Redemptions</p>
                      </td>

                      <td className="px-5 py-5 text-sm text-[#514333]">
                        {dateLabel(coupon.expires_at)}
                      </td>

                      <td className="px-5 py-5">
                        <span className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                          Number(coupon.is_active) === 1
                            ? "border border-green-200 bg-green-50 text-green-700"
                            : "border border-[#e7dfd2] bg-[#f5f2ec] text-[#82776a]"
                        }`}>
                          {Number(coupon.is_active) === 1 ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            title="Edit Coupon"
                            onClick={() => openEdit(coupon)}
                            className="rounded-lg border border-[#e8dfd0] px-3 py-2 text-xs font-semibold text-[#725a37] transition hover:border-[#b69763] hover:bg-[#f8f3e9]"
                          >
                            Edit
                          </button>

                          <button
                            title={Number(coupon.is_active) === 1 ? "Deactivate Coupon" : "Activate Coupon"}
                            onClick={() => toggleStatus(coupon)}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                              Number(coupon.is_active) === 1
                                ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                : "border-green-200 text-green-700 hover:bg-green-50"
                            }`}
                          >
                            {Number(coupon.is_active) === 1 ? "Disable" : "Enable"}
                          </button>

                          <button
                            title="Delete Coupon"
                            onClick={() => deleteCoupon(coupon)}
                            className="rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-[#eee8dd] px-5 py-4 text-xs text-[#938779]">
            Showing {filteredCoupons.length} of {coupons.length} coupons
          </div>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#17120e]/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[#e8dfd0] bg-[#fdfcf9] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#eee8dd] px-6 py-5 sm:px-8">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a18455]">
                  ELARVYN · Promotions
                </p>
                <h2 className="mt-2 font-serif text-2xl text-[#211a14]">
                  {editing ? "Edit Coupon" : "Add Coupon"}
                </h2>
                <p className="mt-1 text-xs text-[#938779]">
                  Configure your discount and usage settings.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e8dfd0] text-[#514333] transition hover:rotate-90 hover:bg-[#f3ede2]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={saveCoupon} className="max-h-[75vh] space-y-5 overflow-y-auto p-6 sm:p-8">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[#514333]">
                  Coupon Code *
                  <input
                    required
                    maxLength={50}
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, "") })}
                    placeholder="e.g. WELCOME10"
                    className={inputClass}
                  />
                </label>

                <label className="text-xs font-semibold text-[#514333]">
                  Discount Type *
                  <select
                    value={form.discount_type}
                    onChange={(e) => setForm({ ...form, discount_type: e.target.value as "percentage" | "fixed" })}
                    className={inputClass}
                  >
                    <option value="percentage">Percentage Discount (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </label>

                <label className="text-xs font-semibold text-[#514333]">
                  Discount Value *
                  <input
                    required
                    type="number"
                    min="0.01"
                    max={form.discount_type === "percentage" ? "100" : undefined}
                    step="0.01"
                    value={form.discount_value}
                    onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                    placeholder={form.discount_type === "percentage" ? "10" : "500"}
                    className={inputClass}
                  />
                </label>

                <label className="text-xs font-semibold text-[#514333]">
                  Minimum Order Amount (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.minimum_order_amount}
                    onChange={(e) => setForm({ ...form, minimum_order_amount: e.target.value })}
                    className={inputClass}
                  />
                </label>

                <label className="text-xs font-semibold text-[#514333]">
                  Maximum Discount (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.maximum_discount}
                    onChange={(e) => setForm({ ...form, maximum_discount: e.target.value })}
                    placeholder="Optional"
                    className={inputClass}
                  />
                </label>

                <label className="text-xs font-semibold text-[#514333]">
                  Total Usage Limit
                  <input
                    type="number"
                    min="1"
                    value={form.usage_limit}
                    onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
                    placeholder="Unlimited"
                    className={inputClass}
                  />
                </label>

                <label className="text-xs font-semibold text-[#514333]">
                  Per Customer Limit
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.per_customer_limit}
                    onChange={(e) => setForm({ ...form, per_customer_limit: e.target.value })}
                    className={inputClass}
                  />
                </label>

                <label className="text-xs font-semibold text-[#514333]">
                  Start Date
                  <input
                    type="datetime-local"
                    value={form.starts_at}
                    onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                    className={inputClass}
                  />
                </label>

                <label className="text-xs font-semibold text-[#514333] sm:col-span-2">
                  Expiry Date
                  <input
                    type="datetime-local"
                    value={form.expires_at}
                    onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                    className={inputClass}
                  />
                </label>
              </div>

              <label className="block text-xs font-semibold text-[#514333]">
                Description
                <textarea
                  rows={3}
                  maxLength={255}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe this coupon..."
                  className={inputClass}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e8dfd0] bg-white p-4">
                <span>
                  <span className="block text-sm font-semibold text-[#30251a]">Activate Coupon</span>
                  <span className="mt-1 block text-xs text-[#938779]">
                    Allow customers to use this coupon when eligible.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-5 w-5 accent-[#9b7746]"
                />
              </label>

              <div className="flex flex-col-reverse gap-3 border-t border-[#eee8dd] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#e5dccd] px-6 py-3 text-sm font-semibold text-[#514333] transition hover:bg-[#f5f2ec]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="group inline-flex items-center justify-center gap-2 rounded-lg bg-[#211a14] px-7 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#9b7746] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="transition-transform duration-300 group-hover:rotate-90">
                    {saving ? "…" : editing ? "✓" : "+"}
                  </span>
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

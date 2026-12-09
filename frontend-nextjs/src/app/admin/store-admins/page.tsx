"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

type Store = {
  id: number;
  name: string;
  slug: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  currency?: string;
  status: string;
};

type StoreAdmin = {
  id: number;
  store_id: number;
  user_id: string;
  name: string;
  email: string;
  phone_country_code?: string | null;
  phone_number?: string | null;
  status: string;
  must_change_password?: number | boolean;
  last_login_at?: string | null;
  created_at?: string | null;
  store_name: string;
  store_slug: string;
};

type RecoveryRequest = {
  id: number;
  request_reference: string;
  request_type: "forgot_user_id" | "forgot_password";
  admin_user_id: number | null;
  store_id: number | null;
  submitted_user_id?: string | null;
  submitted_name: string;
  submitted_contact: string;
  submitted_store_name?: string | null;
  verification_note?: string | null;
  status: string;
  review_notes?: string | null;
  reset_token_expires_at?: string | null;
  created_at?: string | null;
  matched_user_id?: string | null;
  matched_name?: string | null;
  matched_email?: string | null;
  matched_store_name?: string | null;
};

type AuditLog = {
  id: number;
  action: string;
  actor_name?: string | null;
  actor_user_id?: string | null;
  actor_role?: string | null;
  store_name?: string | null;
  description?: string | null;
  ip_address?: string | null;
  created_at?: string | null;
};

async function getAdminCsrf(): Promise<string> {
  const res = await fetch(`${API}/api/admin/csrf`, {
    credentials: "include",
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok || !data?.csrf?.hash) {
    throw new Error("Unable to acquire security token.");
  }
  return data.csrf.hash;
}

export default function MasterStoreAdminsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"admins" | "recovery" | "stores" | "logs">("admins");
  const [stores, setStores] = useState<Store[]>([]);
  const [admins, setAdmins] = useState<StoreAdmin[]>([]);
  const [requests, setRequests] = useState<RecoveryRequest[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Create Store Admin form
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [formStoreId, setFormStoreId] = useState("");
  const [formUserId, setFormUserId] = useState("");
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formStatus, setFormStatus] = useState("active");
  const [submitting, setSubmitting] = useState(false);

  // Edit Store Admin modal
  const [editingAdmin, setEditingAdmin] = useState<StoreAdmin | null>(null);
  const [editStoreId, setEditStoreId] = useState("");
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editStatus, setEditStatus] = useState("active");

  // Create Store form
  const [showCreateStore, setShowCreateStore] = useState(false);
  const [storeName, setStoreName] = useState("");
  const [storeSlug, setStoreSlug] = useState("");
  const [storeCity, setStoreCity] = useState("");
  const [storeState, setStoreState] = useState("");
  const [storeEmail, setStoreEmail] = useState("");
  const [storePhone, setStorePhone] = useState("");

  // Recovery approval modal / token display
  const [reviewingReq, setReviewingReq] = useState<RecoveryRequest | null>(null);
  const [reviewAdminId, setReviewAdminId] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [approvedTokenInfo, setApprovedTokenInfo] = useState<{
    reference: string;
    type: string;
    token: string;
    expiresAt: string;
    userId?: string | null;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [storesRes, adminsRes, reqRes, logsRes] = await Promise.all([
        fetch(`${API}/api/admin/stores`, { credentials: "include", cache: "no-store" }),
        fetch(`${API}/api/admin/store-admins`, { credentials: "include", cache: "no-store" }),
        fetch(`${API}/api/admin/recovery-requests`, { credentials: "include", cache: "no-store" }),
        fetch(`${API}/api/admin/store-admins/audit-logs?limit=60`, { credentials: "include", cache: "no-store" }),
      ]);

      if (storesRes.status === 401 || storesRes.status === 403) {
        router.replace("/admin/login");
        return;
      }

      const [storesJson, adminsJson, reqJson, logsJson] = await Promise.all([
        storesRes.json(),
        adminsRes.json(),
        reqRes.json(),
        logsRes.json(),
      ]);

      setStores(Array.isArray(storesJson.data) ? storesJson.data : []);
      setAdmins(Array.isArray(adminsJson.data) ? adminsJson.data : []);
      setRequests(Array.isArray(reqJson.data) ? reqJson.data : []);
      setLogs(Array.isArray(logsJson.data) ? logsJson.data : []);

      if (!formStoreId && Array.isArray(storesJson.data) && storesJson.data[0]) {
        setFormStoreId(String(storesJson.data[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Store Admin management data.");
    } finally {
      setLoading(false);
    }
  }, [router, formStoreId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateAdmin(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const csrf = await getAdminCsrf();
      const res = await fetch(`${API}/api/admin/store-admins`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({
          store_id: Number(formStoreId),
          user_id: formUserId.trim() || undefined,
          name: formName.trim(),
          email: formEmail.trim(),
          phone_number: formPhone.trim(),
          password: formPassword,
          status: formStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to create Store Admin.");
      }

      setNotice(
        `Store Admin created: ${data.admin.user_id} (${data.admin.store_name}).`
      );
      setShowCreateAdmin(false);
      setFormUserId("");
      setFormName("");
      setFormEmail("");
      setFormPhone("");
      setFormPassword("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create Store Admin.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateAdmin(e: FormEvent) {
    e.preventDefault();
    if (!editingAdmin) return;
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const csrf = await getAdminCsrf();
      const res = await fetch(`${API}/api/admin/store-admins/${editingAdmin.id}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({
          store_id: Number(editStoreId),
          name: editName.trim(),
          email: editEmail.trim(),
          phone_number: editPhone.trim(),
          status: editStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to update Store Admin.");
      }
      setNotice("Store Admin account updated.");
      setEditingAdmin(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(admin: StoreAdmin, nextStatus: string) {
    setError("");
    setNotice("");
    try {
      const csrf = await getAdminCsrf();
      const res = await fetch(`${API}/api/admin/store-admins/${admin.id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Status update failed.");
      }
      setNotice(`Account ${admin.user_id} is now ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    }
  }

  async function handleCreateStore(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const csrf = await getAdminCsrf();
      const res = await fetch(`${API}/api/admin/stores`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({
          name: storeName.trim(),
          slug: storeSlug.trim(),
          city: storeCity.trim(),
          state: storeState.trim(),
          email: storeEmail.trim(),
          phone: storePhone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Unable to create store.");
      }
      setNotice(`Store "${storeName}" created successfully.`);
      setShowCreateStore(false);
      setStoreName("");
      setStoreSlug("");
      setStoreCity("");
      setStoreState("");
      setStoreEmail("");
      setStorePhone("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create store.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApproveRecovery() {
    if (!reviewingReq) return;
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const csrf = await getAdminCsrf();
      const res = await fetch(
        `${API}/api/admin/recovery-requests/${reviewingReq.id}/approve`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": csrf,
          },
          body: JSON.stringify({
            admin_user_id: reviewAdminId ? Number(reviewAdminId) : undefined,
            review_notes: reviewNotes.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Approval failed.");
      }

      setApprovedTokenInfo({
        reference: data.request_reference,
        type: data.request_type,
        token: data.one_time_token,
        expiresAt: data.expires_at,
        userId: data.verified_user_id,
      });
      setReviewingReq(null);
      setReviewNotes("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve request.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRejectRecovery(req: RecoveryRequest) {
    const notes = window.prompt("Optional rejection reason for audit log:") ?? "";
    setError("");
    setNotice("");
    try {
      const csrf = await getAdminCsrf();
      const res = await fetch(`${API}/api/admin/recovery-requests/${req.id}/reject`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrf,
        },
        body: JSON.stringify({ review_notes: notes }),
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || "Rejection failed.");
      }
      setNotice(`Recovery request ${req.request_reference} rejected.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reject request.");
    }
  }

  const pendingRecoveryCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="min-h-screen p-5 sm:p-8 lg:p-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-[#a18459]">
            ELARVYN / PLATFORM GOVERNANCE
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#241b14]">
            Store Admin Management
          </h1>
          <p className="mt-1 text-sm text-[#817568]">
            Provision boutique stores, Store Admin User IDs, recovery approvals, and audit trails.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCreateStore((v) => !v)}
            className="border border-[#c9a875] bg-white px-4 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#514638] hover:bg-[#faf6ee]"
          >
            + NEW STORE
          </button>
          <button
            type="button"
            onClick={() => setShowCreateAdmin((v) => !v)}
            className="bg-[#17120e] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] text-[#e7d1a9] hover:bg-[#2a2018]"
          >
            + CREATE STORE ADMIN
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-5 border border-[#c9a875] bg-[#fbf7ef] px-4 py-3 text-sm text-[#4f3b22]">
          {notice}
        </div>
      )}

      {approvedTokenInfo && (
        <div className="mb-6 border border-[#a18455] bg-[#17120e] p-5 text-[#f6f1e9]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] tracking-[0.22em] text-[#c9a875]">
                ONE-TIME VERIFICATION TOKEN GENERATED
              </p>
              <p className="mt-2 text-sm text-[#e5dccf]">
                Deliver this one-time token securely to the verified Store Admin. It expires at{" "}
                <strong>{approvedTokenInfo.expiresAt}</strong> and is shown only once.
              </p>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                <div className="border border-[#c9a875]/30 bg-black/30 p-3">
                  <span className="block text-[10px] text-[#a99a87]">REFERENCE</span>
                  <strong className="mt-1 block font-mono text-sm text-[#e7d1a9]">
                    {approvedTokenInfo.reference}
                  </strong>
                </div>
                <div className="border border-[#c9a875]/30 bg-black/30 p-3">
                  <span className="block text-[10px] text-[#a99a87]">ONE-TIME TOKEN</span>
                  <strong className="mt-1 block font-mono text-sm text-[#e7d1a9]">
                    {approvedTokenInfo.token}
                  </strong>
                </div>
                {approvedTokenInfo.userId && (
                  <div className="border border-[#c9a875]/30 bg-black/30 p-3">
                    <span className="block text-[10px] text-[#a99a87]">VERIFIED USER ID</span>
                    <strong className="mt-1 block font-mono text-sm text-[#e7d1a9]">
                      {approvedTokenInfo.userId}
                    </strong>
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setApprovedTokenInfo(null)}
              className="border border-[#c9a875]/40 px-3 py-1 text-xs text-[#e7d1a9]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* TABS */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#e4dbce] pb-3">
        {[
          { id: "admins", label: `Store Admins (${admins.length})` },
          {
            id: "recovery",
            label: `Recovery Requests (${pendingRecoveryCount} pending)`,
          },
          { id: "stores", label: `Stores (${stores.length})` },
          { id: "logs", label: `Audit Logs (${logs.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-4 py-2 text-xs font-semibold tracking-wider transition ${
              tab === item.id
                ? "bg-[#17120e] text-[#e7d1a9]"
                : "border border-[#e4dbce] bg-white text-[#5c5043] hover:border-[#c9a875]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* CREATE STORE FORM */}
      {showCreateStore && (
        <form
          onSubmit={handleCreateStore}
          className="mb-7 border border-[#e4dbce] bg-white p-6"
        >
          <h2 className="font-serif text-xl text-[#241b14]">Create New Store</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <input
              required
              placeholder="Store Name (e.g. ELARVYN Mumbai)"
              value={storeName}
              onChange={(e) => {
                setStoreName(e.target.value);
                if (!storeSlug) {
                  setStoreSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "")
                  );
                }
              }}
              className="border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
            />
            <input
              required
              placeholder="Slug (e.g. elarvyn-mumbai)"
              value={storeSlug}
              onChange={(e) => setStoreSlug(e.target.value)}
              className="border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
            />
            <input
              placeholder="City"
              value={storeCity}
              onChange={(e) => setStoreCity(e.target.value)}
              className="border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
            />
            <input
              placeholder="State"
              value={storeState}
              onChange={(e) => setStoreState(e.target.value)}
              className="border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
            />
            <input
              type="email"
              placeholder="Store Email"
              value={storeEmail}
              onChange={(e) => setStoreEmail(e.target.value)}
              className="border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
            />
            <input
              placeholder="Store Phone"
              value={storePhone}
              onChange={(e) => setStorePhone(e.target.value)}
              className="border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
            />
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreateStore(false)}
              className="border border-[#e4dbce] px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-[#17120e] px-5 py-2 text-xs font-semibold tracking-wider text-[#e7d1a9]"
            >
              {submitting ? "SAVING..." : "SAVE STORE"}
            </button>
          </div>
        </form>
      )}

      {/* CREATE STORE ADMIN FORM */}
      {showCreateAdmin && (
        <form
          onSubmit={handleCreateAdmin}
          className="mb-7 border border-[#e4dbce] bg-white p-6"
        >
          <h2 className="font-serif text-xl text-[#241b14]">
            Create Store Admin Account
          </h2>
          <p className="mt-1 text-xs text-[#817568]">
            Leave User ID blank to auto-generate a unique ELARVYN Store Admin ID.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[#6d6052]">Assigned Store *</label>
              <select
                required
                value={formStoreId}
                onChange={(e) => setFormStoreId(e.target.value)}
                className="w-full border border-[#e4dbce] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.slug})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6d6052]">
                Unique User ID (Optional)
              </label>
              <input
                placeholder="e.g. ELV-MUM-01"
                value={formUserId}
                onChange={(e) => setFormUserId(e.target.value.toUpperCase())}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6d6052]">Full Name *</label>
              <input
                required
                placeholder="Boutique Manager Name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6d6052]">Email *</label>
              <input
                required
                type="email"
                placeholder="manager@elarvyn.com"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6d6052]">Phone</label>
              <input
                placeholder="9876543210"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6d6052]">
                Initial Password * (10+ chars, Aa1)
              </label>
              <input
                required
                type="password"
                minLength={10}
                placeholder="Min 10 chars with Aa1"
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6d6052]">Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value)}
                className="w-full border border-[#e4dbce] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a18455]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreateAdmin(false)}
              className="border border-[#e4dbce] px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-[#17120e] px-5 py-2 text-xs font-semibold tracking-wider text-[#e7d1a9]"
            >
              {submitting ? "CREATING..." : "CREATE STORE ADMIN"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-10 text-center text-xs tracking-widest text-[#8d8173]">
          LOADING STORE ADMIN DATA...
        </div>
      ) : tab === "admins" ? (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">USER ID</th>
                <th className="px-4 py-3">NAME & CONTACT</th>
                <th className="px-4 py-3">ASSIGNED STORE</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-4 py-3">LAST LOGIN</th>
                <th className="px-4 py-3 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {admins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#8d8173]">
                    No Store Admin accounts created yet.
                  </td>
                </tr>
              ) : (
                admins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-[#fcfaf6]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#241b14]">
                      {admin.user_id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#241b14]">{admin.name}</p>
                      <p className="text-xs text-[#817568]">{admin.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[#241b14]">{admin.store_name}</p>
                      <p className="text-xs text-[#817568]">Store #{admin.store_id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-1 text-[11px] font-medium capitalize ${
                          admin.status === "active"
                            ? "bg-[#edf4ed] text-[#3f6f4c]"
                            : "bg-[#f8eded] text-[#a34848]"
                        }`}
                      >
                        {admin.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#817568]">
                      {admin.last_login_at || "Never"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAdmin(admin);
                            setEditStoreId(String(admin.store_id));
                            setEditName(admin.name);
                            setEditEmail(admin.email);
                            setEditPhone(admin.phone_number || "");
                            setEditStatus(admin.status);
                          }}
                          className="border border-[#d8cfc1] px-2.5 py-1 text-xs hover:border-[#a18455]"
                        >
                          Edit
                        </button>
                        {admin.status === "active" ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(admin, "inactive")}
                            className="border border-red-200 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(admin, "active")}
                            className="border border-green-200 px-2.5 py-1 text-xs text-green-700 hover:bg-green-50"
                          >
                            Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === "recovery" ? (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">REFERENCE</th>
                <th className="px-4 py-3">TYPE</th>
                <th className="px-4 py-3">SUBMITTED DETAILS</th>
                <th className="px-4 py-3">MATCHED ACCOUNT</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-4 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#8d8173]">
                    No recovery requests found.
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req.id} className="hover:bg-[#fcfaf6]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#241b14]">
                      {req.request_reference}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="border border-[#d8c39d] bg-[#fbf7ef] px-2 py-0.5 text-[11px] font-medium text-[#75572c]">
                        {req.request_type === "forgot_user_id"
                          ? "Forgot User ID"
                          : "Forgot Password"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-[#241b14]">{req.submitted_name}</p>
                      <p className="text-[#817568]">{req.submitted_contact}</p>
                      {req.submitted_user_id && (
                        <p className="font-mono text-[#6a5233]">
                          User ID: {req.submitted_user_id}
                        </p>
                      )}
                      {req.submitted_store_name && (
                        <p className="text-[#817568]">Store: {req.submitted_store_name}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {req.matched_user_id ? (
                        <div>
                          <p className="font-mono font-semibold text-[#241b14]">
                            {req.matched_user_id}
                          </p>
                          <p className="text-[#817568]">
                            {req.matched_name} · {req.matched_store_name}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[#9e9183]">Manual verification needed</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-medium ${
                          req.status === "pending"
                            ? "bg-amber-50 text-amber-800"
                            : req.status === "approved" || req.status === "completed"
                            ? "bg-green-50 text-green-800"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {req.status === "pending" ? (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setReviewingReq(req);
                              setReviewAdminId(req.admin_user_id ? String(req.admin_user_id) : "");
                              setReviewNotes("");
                            }}
                            className="bg-[#17120e] px-3 py-1 text-xs text-[#e7d1a9]"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectRecovery(req)}
                            className="border border-red-200 px-3 py-1 text-xs text-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#9e9183]">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === "stores" ? (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">STORE NAME</th>
                <th className="px-4 py-3">SLUG</th>
                <th className="px-4 py-3">LOCATION</th>
                <th className="px-4 py-3">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {stores.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 text-xs font-mono">#{s.id}</td>
                  <td className="px-4 py-3 font-medium text-[#241b14]">{s.name}</td>
                  <td className="px-4 py-3 text-xs text-[#817568]">{s.slug}</td>
                  <td className="px-4 py-3 text-xs text-[#817568]">
                    {[s.city, s.state, s.country].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">{s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">TIMESTAMP</th>
                <th className="px-4 py-3">ACTION</th>
                <th className="px-4 py-3">ACTOR</th>
                <th className="px-4 py-3">STORE</th>
                <th className="px-4 py-3">DESCRIPTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[#8d8173]">
                    No audit logs recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="text-xs">
                    <td className="px-4 py-3 text-[#817568]">{log.created_at}</td>
                    <td className="px-4 py-3 font-mono text-[#241b14]">{log.action}</td>
                    <td className="px-4 py-3">
                      {log.actor_name || "Anonymous"}{" "}
                      {log.actor_user_id ? `(${log.actor_user_id})` : ""}
                    </td>
                    <td className="px-4 py-3">{log.store_name || "—"}</td>
                    <td className="px-4 py-3 text-[#514638]">{log.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* EDIT STORE ADMIN MODAL */}
      {editingAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleUpdateAdmin}
            className="w-full max-w-lg border border-[#c9a875] bg-white p-6"
          >
            <h3 className="font-serif text-2xl text-[#241b14]">
              Edit Store Admin ({editingAdmin.user_id})
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[#6d6052]">Store Assignment</label>
                <select
                  value={editStoreId}
                  onChange={(e) => setEditStoreId(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6d6052]">Name</label>
                <input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6d6052]">Email</label>
                <input
                  required
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6d6052]">Phone</label>
                <input
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6d6052]">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="border border-[#e4dbce] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#17120e] px-5 py-2 text-xs font-semibold text-[#e7d1a9]"
              >
                {submitting ? "SAVING..." : "SAVE CHANGES"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* APPROVE RECOVERY MODAL */}
      {reviewingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg border border-[#c9a875] bg-white p-6">
            <h3 className="font-serif text-2xl text-[#241b14]">
              Approve Recovery Request
            </h3>
            <p className="mt-1 text-xs text-[#817568]">
              Reference: <strong>{reviewingReq.request_reference}</strong> ·{" "}
              {reviewingReq.request_type === "forgot_user_id"
                ? "Forgot User ID"
                : "Forgot Password"}
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs text-[#6d6052]">
                  Verified Store Admin Account *
                </label>
                <select
                  value={reviewAdminId}
                  onChange={(e) => setReviewAdminId(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                >
                  <option value="">Select Store Admin...</option>
                  {admins.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.user_id} — {a.name} ({a.store_name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6d6052]">
                  Verification Notes
                </label>
                <textarea
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Identity verified via registered contact..."
                  className="w-full border border-[#e4dbce] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReviewingReq(null)}
                className="border border-[#e4dbce] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting || !reviewAdminId}
                onClick={handleApproveRecovery}
                className="bg-[#17120e] px-5 py-2 text-xs font-semibold text-[#e7d1a9] disabled:opacity-50"
              >
                {submitting ? "APPROVING..." : "APPROVE & GENERATE TOKEN"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useStoreAdmin } from "@/components/store-admin/StoreAdminContext";
import { formatDateTime, storeAdminFetch } from "@/lib/store-admin/api";

type ActivityItem = {
  id: number;
  action: string;
  description?: string | null;
  ip_address?: string | null;
  created_at: string;
};

function AccountContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as "profile" | "password" | "activity") || "profile";
  const { admin, store, refreshSession } = useStoreAdmin();

  const [tab, setTab] = useState<"profile" | "password" | "activity">(initialTab);
  const [name, setName] = useState(admin?.name || "");
  const [countryCode, setCountryCode] = useState(admin?.phone_country_code || "+91");
  const [phone, setPhone] = useState(admin?.phone_number || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab === "password" || paramTab === "activity" || paramTab === "profile") {
      setTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (admin) {
      setName(admin.name || "");
      setCountryCode(admin.phone_country_code || "+91");
      setPhone(admin.phone_number || "");
    }
  }, [admin]);

  useEffect(() => {
    if (tab === "activity") {
      storeAdminFetch<{ data: ActivityItem[] }>("/api/store-admin/activity")
        .then((res) => setActivities(res.data || []))
        .catch(() => {});
    }
  }, [tab]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await storeAdminFetch("/api/store-admin/profile/update", {
        method: "POST",
        requireCsrf: true,
        body: JSON.stringify({
          name: name.trim(),
          phone_country_code: countryCode.trim(),
          phone_number: phone.trim(),
        }),
      });
      setNotice("Profile details updated successfully.");
      await refreshSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      await storeAdminFetch("/api/store-admin/change-password", {
        method: "POST",
        requireCsrf: true,
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice("Password updated successfully.");
      await refreshSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to change password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7">
        <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
          STORE ADMIN ACCOUNT
        </p>
        <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Account & Security</h1>
      </div>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#e4dbce] pb-3">
        {[
          { id: "profile", label: "My Profile" },
          { id: "password", label: "Change Password" },
          { id: "activity", label: "Activity History" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id as typeof tab);
              setError("");
              setNotice("");
            }}
            className={`px-4 py-2 text-xs font-semibold tracking-wider ${
              tab === item.id
                ? "bg-[#17120e] text-[#e7d1a9]"
                : "border border-[#e4dbce] bg-white text-[#5c5043]"
            }`}
          >
            {item.label}
          </button>
        ))}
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

      {tab === "profile" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="border border-[#e4dbce] bg-white p-6">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
              CREDENTIALS & ASSIGNMENT
            </p>
            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="text-[#8a7c6b]">User ID</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-[#241b14]">
                  {admin?.user_id}
                </dd>
              </div>
              <div>
                <dt className="text-[#8a7c6b]">Email</dt>
                <dd className="mt-0.5 text-[#241b14]">{admin?.email}</dd>
              </div>
              <div>
                <dt className="text-[#8a7c6b]">Assigned Store</dt>
                <dd className="mt-0.5 font-medium text-[#241b14]">{store?.name}</dd>
              </div>
              <div>
                <dt className="text-[#8a7c6b]">Role</dt>
                <dd className="mt-0.5 text-[#241b14]">{admin?.role}</dd>
              </div>
              <div>
                <dt className="text-[#8a7c6b]">Last Sign In</dt>
                <dd className="mt-0.5 text-[#241b14]">
                  {formatDateTime(admin?.last_login_at)}
                </dd>
              </div>
            </dl>
          </div>

          <form
            onSubmit={handleSaveProfile}
            className="border border-[#e4dbce] bg-white p-6 lg:col-span-2"
          >
            <h2 className="font-serif text-xl text-[#241b14]">Update Profile</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#6e6255]">Full Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6e6255]">Country Code</label>
                <input
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#6e6255]">Phone Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="mt-6 bg-[#17120e] px-6 py-2.5 text-xs font-semibold tracking-wider text-[#e7d1a9]"
            >
              {saving ? "SAVING..." : "SAVE PROFILE"}
            </button>
          </form>
        </div>
      ) : tab === "password" ? (
        <form
          onSubmit={handleChangePassword}
          className="max-w-lg border border-[#e4dbce] bg-white p-6"
        >
          <h2 className="font-serif text-xl text-[#241b14]">Change Password</h2>
          <p className="mt-1 text-xs text-[#7a6d5f]">
            Password must be at least 10 characters and include uppercase, lowercase, and numeric characters.
          </p>
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">Current Password *</label>
              <input
                required
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">New Password *</label>
              <input
                required
                type="password"
                minLength={10}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6e6255]">
                Confirm New Password *
              </label>
              <input
                required
                type="password"
                minLength={10}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border border-[#e4dbce] px-3 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="bg-[#17120e] px-6 py-2.5 text-xs font-semibold tracking-wider text-[#e7d1a9]"
            >
              {saving ? "UPDATING..." : "UPDATE PASSWORD"}
            </button>
          </div>
        </form>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[650px] text-left text-xs">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] tracking-[0.14em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">DATE</th>
                <th className="px-4 py-3">ACTION</th>
                <th className="px-4 py-3">DESCRIPTION</th>
                <th className="px-4 py-3">IP ADDRESS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-[#8a7c6b]">
                    No account activity recorded yet.
                  </td>
                </tr>
              ) : (
                activities.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 text-[#6e6255]">
                      {formatDateTime(a.created_at)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#241b14]">{a.action}</td>
                    <td className="px-4 py-3 text-[#3a3026]">{a.description || "—"}</td>
                    <td className="px-4 py-3 font-mono text-[#8a7c6b]">
                      {a.ip_address || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function StoreAdminAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING ACCOUNT...
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}

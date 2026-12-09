"use client";

import { useCallback, useEffect, useState } from "react";
import { storeAdminFetch } from "@/lib/store-admin/api";

type Appointment = {
  id: number;
  appointment_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  experience_type: string;
  consultation_type: string;
  appointment_date: string;
  appointment_time: string;
  customer_message?: string | null;
  status: string;
  boutique_name?: string | null;
  boutique_city?: string | null;
};

const STATUSES = ["pending", "confirmed", "completed", "cancelled", "no_show"];

export default function StoreAdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [consultationFilter, setConsultationFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (consultationFilter) params.set("consultation_type", consultationFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await storeAdminFetch<{ data: Appointment[] }>(
        `/api/store-admin/appointments?${params.toString()}`
      );
      setAppointments(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load appointments.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, consultationFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: number, nextStatus: string) {
    setError("");
    setNotice("");
    setUpdatingId(id);
    try {
      await storeAdminFetch(`/api/store-admin/appointments/${id}/status`, {
        method: "PATCH",
        requireCsrf: true,
        body: JSON.stringify({ status: nextStatus }),
      });
      setNotice(`Appointment status updated to ${nextStatus}.`);
      if (selected?.id === id) {
        setSelected({ ...selected, status: nextStatus });
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7">
        <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
          BOUTIQUE CONSULTATIONS
        </p>
        <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Store Appointments</h1>
        <p className="mt-1 text-sm text-[#7a6d5f]">
          Manage private jewellery consultations and bridal appointments assigned to your store.
        </p>
      </div>

      <div className="mb-6 grid gap-3 border border-[#e4dbce] bg-white p-4 sm:grid-cols-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search booking #, client name, email, phone..."
          className="border border-[#e4dbce] px-3 py-2 text-sm outline-none focus:border-[#a18455]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
        <select
          value={consultationFilter}
          onChange={(e) => setConsultationFilter(e.target.value)}
          className="border border-[#e4dbce] bg-white px-3 py-2 text-sm"
        >
          <option value="">All Consultation Types</option>
          <option value="in_store">In-Store</option>
          <option value="virtual">Virtual</option>
        </select>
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

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING APPOINTMENTS...
        </div>
      ) : appointments.length === 0 ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-sm text-[#8a7c6b]">
          No appointments assigned to your store match these filters.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">BOOKING REF</th>
                <th className="px-4 py-3">CLIENT</th>
                <th className="px-4 py-3">EXPERIENCE</th>
                <th className="px-4 py-3">DATE & TIME</th>
                <th className="px-4 py-3">STATUS</th>
                <th className="px-4 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {appointments.map((apt) => (
                <tr key={apt.id} className="hover:bg-[#fcfaf6]">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#241b14]">
                    {apt.appointment_number}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#241b14]">{apt.customer_name}</p>
                    <p className="text-xs text-[#8a7c6b]">
                      {apt.customer_email} · {apt.customer_phone}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">
                    <p className="text-[#241b14]">
                      {apt.experience_type.replace(/_/g, " ")}
                    </p>
                    <p className="text-[#8a7c6b]">
                      {apt.consultation_type.replace(/_/g, " ")}
                      {apt.boutique_name ? ` · ${apt.boutique_name}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#241b14]">
                    {apt.appointment_date} · {apt.appointment_time.slice(0, 5)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <select
                      disabled={updatingId === apt.id}
                      value={apt.status}
                      onChange={(e) => updateStatus(apt.id, e.target.value)}
                      className="border border-[#d8cfc1] bg-white px-2.5 py-1 text-xs capitalize"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(apt)}
                      className="border border-[#d8cfc1] px-3 py-1.5 text-xs hover:border-[#a18455]"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-lg border border-[#c9a875] bg-white p-6">
            <div className="flex items-start justify-between border-b border-[#eee7dd] pb-3">
              <div>
                <p className="font-mono text-xs text-[#a18455]">
                  {selected.appointment_number}
                </p>
                <h2 className="mt-1 font-serif text-2xl text-[#241b14]">
                  {selected.customer_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="border border-[#d8cfc1] px-3 py-1 text-xs"
              >
                Close
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#8a7c6b]">Email</dt>
                <dd>{selected.customer_email}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8a7c6b]">Phone</dt>
                <dd>{selected.customer_phone}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8a7c6b]">Experience</dt>
                <dd className="capitalize">{selected.experience_type.replace(/_/g, " ")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8a7c6b]">Consultation Type</dt>
                <dd className="capitalize">{selected.consultation_type.replace(/_/g, " ")}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8a7c6b]">Scheduled Slot</dt>
                <dd>
                  {selected.appointment_date} at {selected.appointment_time.slice(0, 5)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#8a7c6b]">Status</dt>
                <dd className="capitalize font-semibold">{selected.status}</dd>
              </div>
            </dl>
            {selected.customer_message && (
              <div className="mt-4 border-t border-[#eee7dd] pt-3 text-xs text-[#514638]">
                <strong>Client Notes:</strong> {selected.customer_message}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

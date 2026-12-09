"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  formatDateTime,
  formatINR,
  storeAdminFetch,
} from "@/lib/store-admin/api";

type Customer = {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  country_code?: string | null;
  account_status?: string;
  orders_count: number | string;
  total_spent: number | string;
  last_order_at?: string | null;
  created_at?: string | null;
};

type CustomerOrder = {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  total_amount: number | string;
  created_at: string;
};

export default function StoreAdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<{
    customer: Customer;
    orders: CustomerOrder[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      const res = await storeAdminFetch<{ data: Customer[] }>(
        `/api/store-admin/customers?${params.toString()}`
      );
      setCustomers(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function openDetails(id: number) {
    setDetailLoading(true);
    try {
      const res = await storeAdminFetch<{
        customer: Customer;
        orders: CustomerOrder[];
      }>(`/api/store-admin/customers/${id}`);
      setSelected(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load customer details.");
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10">
      <div className="mb-7">
        <p className="text-[10px] font-semibold tracking-[0.26em] text-[#a18455]">
          CLIENTELE
        </p>
        <h1 className="mt-2 font-serif text-3xl text-[#241b14]">Store Customers</h1>
        <p className="mt-1 text-sm text-[#7a6d5f]">
          Customers associated with your assigned boutique and their store order history.
        </p>
      </div>

      <div className="mb-6 border border-[#e4dbce] bg-white p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name, email, or phone..."
          className="w-full border border-[#e4dbce] px-3 py-2 text-sm outline-none focus:border-[#a18455] sm:max-w-md"
        />
      </div>

      {error && (
        <div className="mb-5 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-xs tracking-widest text-[#8a7c6b]">
          LOADING CUSTOMERS...
        </div>
      ) : customers.length === 0 ? (
        <div className="border border-[#e4dbce] bg-white p-12 text-center text-sm text-[#8a7c6b]">
          No store customers found.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#e4dbce] bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[#e4dbce] bg-[#faf7f2] text-[10px] tracking-[0.16em] text-[#817568]">
              <tr>
                <th className="px-4 py-3">CUSTOMER</th>
                <th className="px-4 py-3">CONTACT</th>
                <th className="px-4 py-3">ORDERS</th>
                <th className="px-4 py-3">PAID SPEND</th>
                <th className="px-4 py-3">JOINED</th>
                <th className="px-4 py-3 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee7dd]">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-[#fcfaf6]">
                  <td className="px-4 py-3 font-medium text-[#241b14]">{c.name}</td>
                  <td className="px-4 py-3 text-xs text-[#6e6255]">
                    <p>{c.email || "—"}</p>
                    <p>{c.phone ? `${c.country_code || ""} ${c.phone}` : "—"}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">{c.orders_count}</td>
                  <td className="px-4 py-3 text-xs font-medium text-[#241b14]">
                    {formatINR(c.total_spent)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6e6255]">
                    {formatDateTime(c.created_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openDetails(c.id)}
                      className="border border-[#d8cfc1] px-3 py-1.5 text-xs font-medium text-[#3b2f24] hover:border-[#a18455]"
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

      {(detailLoading || selected) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#c9a875] bg-white p-6">
            {detailLoading ? (
              <p className="py-8 text-center text-xs tracking-widest text-[#8a7c6b]">
                LOADING CLIENT PROFILE...
              </p>
            ) : selected ? (
              <>
                <div className="flex items-start justify-between border-b border-[#eee7dd] pb-4">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.2em] text-[#a18455]">
                      CUSTOMER PROFILE
                    </p>
                    <h2 className="mt-1 font-serif text-2xl text-[#241b14]">
                      {selected.customer.name}
                    </h2>
                    <p className="mt-1 text-xs text-[#6e6255]">
                      {selected.customer.email || "No email"} ·{" "}
                      {selected.customer.phone || "No phone"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="border border-[#d8cfc1] px-3 py-1 text-xs"
                  >
                    Close
                  </button>
                </div>

                <h3 className="mt-5 font-serif text-lg text-[#241b14]">
                  Store Order History ({selected.orders.length})
                </h3>

                {selected.orders.length === 0 ? (
                  <p className="mt-3 text-xs text-[#8a7c6b]">
                    No orders placed yet at this store.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-[#eee7dd] border border-[#e4dbce]">
                    {selected.orders.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <Link
                            href={`/store-admin/orders/${o.id}`}
                            className="font-mono font-semibold text-[#241b14] hover:underline"
                          >
                            {o.order_number}
                          </Link>
                          <p className="mt-0.5 text-[#8a7c6b]">
                            {formatDateTime(o.created_at)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-[#241b14]">
                            {formatINR(o.total_amount)}
                          </p>
                          <p className="mt-0.5 capitalize text-[#6e6255]">
                            {o.status} · {o.payment_status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

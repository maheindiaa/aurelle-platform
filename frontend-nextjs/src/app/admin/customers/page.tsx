"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type CustomerOrder = {
  id: number;
  order_number?: string;
  status?: string;
  payment_status?: string;
  payment_method?: string;
  total_amount?: number | string;
  created_at?: string;
};

type Customer = {
  id: number;
  name?: string;
  email?: string;
  phone?: string;
  created_at?: string;
};

type CustomerDetails = {
  customer: Customer;
  orders: CustomerOrder[];
};

function formatCurrency(value?: number | string) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name?: string) {
  if (!name) return "CU";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function statusStyle(status?: string) {
  const value = (status || "").toLowerCase();

  if (value === "delivered" || value === "paid") {
    return "bg-green-50 text-green-700";
  }

  if (value === "cancelled" || value === "failed") {
    return "bg-red-50 text-red-700";
  }

  if (value === "shipped" || value === "processing") {
    return "bg-blue-50 text-blue-700";
  }

  return "bg-amber-50 text-amber-700";
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/admin/customers`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(
          result.message || "Unable to load customers."
        );
      }

      setCustomers(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openCustomer = async (id: number) => {
    setDetailLoading(true);
    setDetailError("");
    setSelectedCustomer(null);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/customers/${id}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(
          result.message || "Unable to load customer details."
        );
      }

      setSelectedCustomer({
        customer: result.customer,
        orders: Array.isArray(result.orders) ? result.orders : [],
      });
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Unable to load customer details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) => {
      return (
        String(customer.id).includes(query) ||
        (customer.name || "").toLowerCase().includes(query) ||
        (customer.email || "").toLowerCase().includes(query) ||
        (customer.phone || "").toLowerCase().includes(query)
      );
    });
  }, [customers, search]);

  const totalCustomers = customers.length;

  return (
    <div className="min-h-screen bg-[#f7f5f0] p-4 text-[#29251f] sm:p-6 lg:p-8">

      {/* PAGE HEADER */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#a17d43]">
            ELARVYN / MANAGEMENT
          </p>

          <h1 className="font-serif text-3xl text-[#29251f] sm:text-4xl">
            Customers
          </h1>

          <p className="mt-2 text-sm text-[#888176]">
            Manage your customer relationships and purchase history.
          </p>
        </div>

        <button
          onClick={loadCustomers}
          disabled={loading}
          className="flex items-center justify-center gap-2 border border-[#d8cbb5] bg-white px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#72572f] transition hover:bg-[#f5efe4] disabled:opacity-50"
        >
          <span>↻</span>
          Refresh
        </button>
      </div>

      {/* SUMMARY */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="border border-[#e9e4da] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#938a7d]">
            Total Customers
          </p>

          <p className="mt-3 font-serif text-3xl text-[#29251f]">
            {loading ? "—" : totalCustomers}
          </p>

          <p className="mt-2 text-xs text-[#999184]">
            Registered customer accounts
          </p>
        </div>

        <div className="border border-[#e9e4da] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#938a7d]">
            Search Results
          </p>

          <p className="mt-3 font-serif text-3xl text-[#29251f]">
            {loading ? "—" : filteredCustomers.length}
          </p>

          <p className="mt-2 text-xs text-[#999184]">
            Customers matching your search
          </p>
        </div>
      </div>

      {/* CUSTOMER TABLE */}
      <div className="overflow-hidden border border-[#e9e4da] bg-white">

        <div className="flex flex-col gap-4 border-b border-[#eee9df] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl">Customer Directory</h2>
            <p className="mt-1 text-xs text-[#999184]">
              View customer profiles and order history.
            </p>
          </div>

          <div className="w-full sm:max-w-xs">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone or ID..."
              className="w-full border border-[#e9e4da] bg-[#fcfbf9] px-4 py-3 text-xs text-[#29251f] outline-none transition placeholder:text-[#aaa196] focus:border-[#b08a4a]"
            />
          </div>
        </div>

        {error && (
          <div className="m-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={loadCustomers}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left">
            <thead>
              <tr className="border-b border-[#eee9df] bg-[#fcfbf9]">
                <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#938a7d]">
                  Customer
                </th>
                <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#938a7d]">
                  Contact
                </th>
                <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#938a7d]">
                  Customer ID
                </th>
                <th className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#938a7d]">
                  Registered
                </th>
                <th className="px-5 py-4 text-right text-[10px] font-semibold uppercase tracking-[0.15em] text-[#938a7d]">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-sm text-[#999184]">
                    Loading customers...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <p className="font-serif text-xl text-[#51483c]">
                      No customers found
                    </p>
                    <p className="mt-2 text-xs text-[#999184]">
                      Try another search or check your customer records.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-b border-[#f0ece5] transition hover:bg-[#fcfbf8]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f2eadc] font-serif text-sm text-[#8c6b39]">
                          {getInitials(customer.name)}
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-[#342e26]">
                            {customer.name || "Unnamed Customer"}
                          </p>
                          <p className="mt-1 text-[10px] text-[#aaa196]">
                            Customer
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-xs text-[#51483c]">
                        {customer.email || "No email"}
                      </p>
                      <p className="mt-1 text-xs text-[#999184]">
                        {customer.phone || "No phone"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs text-[#71685b]">
                        #{customer.id}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-[#71685b]">
                      {formatDate(customer.created_at)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => openCustomer(customer.id)}
                        className="border border-[#d8cbb5] px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#856738] transition hover:bg-[#f5efe4]"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-[#eee9df] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-[11px] text-[#999184]">
            Showing {filteredCustomers.length} of {totalCustomers} customers
          </p>

          <p className="text-[10px] uppercase tracking-wider text-[#a17d43]">
            ELARVYN — Fine Jewellery House
          </p>
        </div>
      </div>

      {/* CUSTOMER DETAIL DRAWER */}
      {(detailLoading || selectedCustomer || detailError) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div
            className="absolute inset-0"
            onClick={() => {
              setSelectedCustomer(null);
              setDetailError("");
            }}
          />

          <div className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto bg-[#fcfbf8] shadow-2xl">

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e9e4da] bg-white px-6 py-5">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#a17d43]">
                  ELARVYN / CUSTOMER PROFILE
                </p>
                <h2 className="mt-1 font-serif text-2xl">
                  Customer Details
                </h2>
              </div>

              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  setDetailError("");
                }}
                className="flex h-9 w-9 items-center justify-center border border-[#e9e4da] text-xl text-[#71685b] hover:bg-[#f7f5f0]"
                aria-label="Close customer details"
              >
                ×
              </button>
            </div>

            {detailLoading ? (
              <div className="p-10 text-center text-sm text-[#999184]">
                Loading customer profile...
              </div>
            ) : detailError ? (
              <div className="m-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {detailError}
              </div>
            ) : selectedCustomer ? (
              <div className="space-y-6 p-6">

                {/* PROFILE */}
                <div className="border border-[#e9e4da] bg-white p-5">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f2eadc] font-serif text-xl text-[#8c6b39]">
                      {getInitials(selectedCustomer.customer.name)}
                    </div>

                    <div>
                      <h3 className="font-serif text-2xl">
                        {selectedCustomer.customer.name || "Unnamed Customer"}
                      </h3>
                      <p className="mt-1 text-xs text-[#999184]">
                        Customer ID: #{selectedCustomer.customer.id}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 space-y-4 border-t border-[#eee9df] pt-5">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#a17d43]">
                        Email Address
                      </p>
                      <p className="mt-1 break-all text-sm text-[#51483c]">
                        {selectedCustomer.customer.email || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#a17d43]">
                        Phone Number
                      </p>
                      <p className="mt-1 text-sm text-[#51483c]">
                        {selectedCustomer.customer.phone || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#a17d43]">
                        Registration Date
                      </p>
                      <p className="mt-1 text-sm text-[#51483c]">
                        {formatDate(selectedCustomer.customer.created_at)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ORDER SUMMARY */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="border border-[#e9e4da] bg-white p-4">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[#938a7d]">
                      Total Orders
                    </p>
                    <p className="mt-2 font-serif text-2xl">
                      {selectedCustomer.orders.length}
                    </p>
                  </div>

                  <div className="border border-[#e9e4da] bg-white p-4">
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-[#938a7d]">
                      Total Purchase
                    </p>
                    <p className="mt-2 font-serif text-2xl">
                      {formatCurrency(
                        selectedCustomer.orders.reduce(
                          (sum, order) =>
                            sum + Number(order.total_amount || 0),
                          0
                        )
                      )}
                    </p>
                  </div>
                </div>

                {/* ORDER HISTORY */}
                <div className="border border-[#e9e4da] bg-white">
                  <div className="border-b border-[#eee9df] p-5">
                    <h3 className="font-serif text-xl">
                      Order History
                    </h3>
                    <p className="mt-1 text-xs text-[#999184]">
                      Previous purchases by this customer.
                    </p>
                  </div>

                  {selectedCustomer.orders.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#999184]">
                      No orders found for this customer.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#eee9df]">
                      {selectedCustomer.orders.map((order) => (
                        <div key={order.id} className="p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#342e26]">
                                {order.order_number || `Order #${order.id}`}
                              </p>
                              <p className="mt-1 text-[10px] text-[#999184]">
                                {formatDate(order.created_at)}
                              </p>
                            </div>

                            <p className="text-sm font-semibold text-[#72572f]">
                              {formatCurrency(order.total_amount)}
                            </p>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-2">
                            <span className={`px-2.5 py-1 text-[9px] font-semibold uppercase ${statusStyle(order.status)}`}>
                              {order.status || "Unknown"}
                            </span>

                            <span className={`px-2.5 py-1 text-[9px] font-semibold uppercase ${statusStyle(order.payment_status)}`}>
                              Payment: {order.payment_status || "Unknown"}
                            </span>
                          </div>

                          {order.payment_method && (
                            <p className="mt-3 text-[10px] text-[#999184]">
                              Payment Method: {order.payment_method}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

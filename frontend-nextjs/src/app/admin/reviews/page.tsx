"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type ReviewStatus = "pending" | "approved" | "rejected";

type Review = {
  id: number;
  store_id: number;
  product_id: number | null;
  product_name: string | null;
  customer_id: number | null;
  customer_name: string;
  customer_email: string | null;
  rating: number;
  title: string | null;
  comment: string;
  status: ReviewStatus;
  verified_purchase: number | boolean;
  created_at: string;
  updated_at?: string;
};

type ReviewSummary = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

type ReviewResponse = {
  status: string;
  summary?: ReviewSummary;
  total?: number;
  data?: Review[];
  message?: string;
};

type CsrfResponse = {
  status?: string;
  hash?: string;
  csrf?: {
    hash?: string;
  };
};

const EMPTY_SUMMARY: ReviewSummary = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
};

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status: ReviewStatus) {
  switch (status) {
    case "approved":
      return "bg-green-50 text-green-700 border-green-200";
    case "rejected":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
}

function StatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${getStatusStyle(
        status
      )}`}
    >
      {status}
    </span>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={
            star <= rating ? "text-[#b08a4a]" : "text-[#ded8cc]"
          }
        >
          ★
        </span>
      ))}
      <span className="ml-1 text-xs text-[#777066]">{rating}/5</span>
    </div>
  );
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>(EMPTY_SUMMARY);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedReview, setSelectedReview] = useState<Review | null>(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const query = params.toString();

      const response = await fetch(
        `${API_URL}/api/admin/reviews${query ? `?${query}` : ""}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
      );

      const result: ReviewResponse = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Unable to load reviews.");
      }

      setReviews(Array.isArray(result.data) ? result.data : []);
      setSummary(result.summary || EMPTY_SUMMARY);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadReviews();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadReviews]);

  const filteredReviews = useMemo(() => reviews, [reviews]);

  async function getCsrfToken() {
    const response = await fetch(`${API_URL}/api/admin/csrf`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    const result: CsrfResponse = await response.json();

    if (!response.ok) {
      throw new Error("Unable to obtain CSRF token.");
    }

    const token = result.csrf?.hash || result.hash;

    if (!token) {
      throw new Error("CSRF token not found in API response.");
    }

    return token;
  }

  async function updateReviewStatus(
    review: Review,
    status: ReviewStatus
  ) {
    const confirmed = window.confirm(
      `Are you sure you want to ${status} this review?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(review.id);
      setMessage("");
      setError("");

      const csrfToken = await getCsrfToken();

      const response = await fetch(
        `${API_URL}/api/admin/reviews/${review.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "X-CSRF-TOKEN": csrfToken,
          },
          body: JSON.stringify({ status }),
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Status update failed.");
      }

      setMessage(`Review ${status} successfully.`);
      setSelectedReview(null);

      await loadReviews();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update review."
      );
    } finally {
      setActionLoading(null);
    }
  }

  async function deleteReview(review: Review) {
    const confirmed = window.confirm(
      `Delete review #${review.id}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setActionLoading(review.id);
      setMessage("");
      setError("");

      const csrfToken = await getCsrfToken();

      const response = await fetch(
        `${API_URL}/api/admin/reviews/${review.id}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "X-CSRF-TOKEN": csrfToken,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || result.status !== "success") {
        throw new Error(result.message || "Delete failed.");
      }

      setMessage("Review deleted successfully.");
      setSelectedReview(null);

      await loadReviews();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete review."
      );
    } finally {
      setActionLoading(null);
    }
  }

  const stats = [
    {
      label: "Total Reviews",
      value: summary.total,
      detail: "All customer reviews",
      color: "text-[#29251f]",
    },
    {
      label: "Pending",
      value: summary.pending,
      detail: "Awaiting moderation",
      color: "text-amber-700",
    },
    {
      label: "Approved",
      value: summary.approved,
      detail: "Visible to customers",
      color: "text-green-700",
    },
    {
      label: "Rejected",
      value: summary.rejected,
      detail: "Not published",
      color: "text-red-700",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f7f5f0] p-4 text-[#29251f] sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px] space-y-7">

        {/* PAGE HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#a17d43]">
              ELARVYN / CUSTOMER EXPERIENCE
            </p>

            <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">
              Reviews Management
            </h1>

            <p className="mt-2 text-sm text-[#777066]">
              Manage customer feedback, product ratings and review moderation.
            </p>
          </div>

          <button
            onClick={loadReviews}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 border border-[#dcd4c6] bg-white px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#57472f] transition hover:border-[#b08a4a] disabled:opacity-50"
          >
            <span>↻</span>
            Refresh Reviews
          </button>
        </div>

        {/* NOTIFICATIONS */}
        {message && (
          <div className="border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {message}
          </div>
        )}

        {error && (
          <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="border border-[#e9e4da] bg-white p-5 shadow-[0_2px_10px_rgba(40,30,10,0.025)]"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#898174]">
                {stat.label}
              </p>

              <p className={`mt-4 font-serif text-3xl ${stat.color}`}>
                {stat.value.toLocaleString("en-IN")}
              </p>

              <p className="mt-2 text-xs text-[#999185]">
                {stat.detail}
              </p>
            </div>
          ))}
        </div>

        {/* FILTERS */}
        <div className="border border-[#e9e4da] bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-serif text-xl">Customer Reviews</h2>
              <p className="mt-1 text-xs text-[#898174]">
                Review and moderate submitted feedback.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a39a8c]">
                  ⌕
                </span>

                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search customer, product..."
                  className="h-11 w-full border border-[#e9e4da] bg-[#fdfcf9] pl-9 pr-4 text-sm outline-none transition focus:border-[#b08a4a] sm:w-64"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-11 border border-[#e9e4da] bg-[#fdfcf9] px-4 text-sm outline-none focus:border-[#b08a4a]"
              >
                <option value="all">All Reviews</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* REVIEWS TABLE */}
        <div className="overflow-hidden border border-[#e9e4da] bg-white">
          <div className="flex items-center justify-between border-b border-[#eee9df] px-5 py-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6f6659]">
              Review Records
            </h3>

            <span className="text-xs text-[#918879]">
              {filteredReviews.length} records
            </span>
          </div>

          {loading ? (
            <div className="py-20 text-center text-sm text-[#898174]">
              Loading reviews...
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="px-5 py-20 text-center">
              <div className="mb-3 text-3xl text-[#c5bba9]">☆</div>
              <h3 className="font-serif text-xl">No reviews found</h3>
              <p className="mt-2 text-sm text-[#999185]">
                No reviews match your current search or filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-[#faf9f6]">
                  <tr className="border-b border-[#eee9df] text-[10px] font-semibold uppercase tracking-[0.14em] text-[#898174]">
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">Rating</th>
                    <th className="px-5 py-4">Review</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#f0ece5]">
                  {filteredReviews.map((review) => (
                    <tr
                      key={review.id}
                      className="transition hover:bg-[#fdfcf9]"
                    >
                      <td className="px-5 py-5">
                        <p className="text-sm font-semibold text-[#383229]">
                          {review.customer_name}
                        </p>
                        <p className="mt-1 text-xs text-[#92897c]">
                          {review.customer_email || "No email"}
                        </p>

                        {Boolean(review.verified_purchase) && (
                          <span className="mt-2 inline-block text-[9px] font-semibold uppercase tracking-wider text-green-700">
                            ✓ Verified purchase
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-5">
                        <p className="max-w-[170px] truncate text-sm text-[#51483b]">
                          {review.product_name || "Product unavailable"}
                        </p>
                        <p className="mt-1 text-[10px] text-[#a49a8b]">
                          Product ID: {review.product_id ?? "—"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <Stars rating={Math.max(0, Math.min(5, Number(review.rating) || 0))} />
                      </td>

                      <td className="px-5 py-5">
                        <p className="max-w-[190px] truncate text-sm font-medium text-[#51483b]">
                          {review.title || "Customer feedback"}
                        </p>
                        <p className="mt-1 max-w-[190px] truncate text-xs text-[#92897c]">
                          {review.comment}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <StatusBadge status={review.status} />
                      </td>

                      <td className="whitespace-nowrap px-5 py-5 text-xs text-[#81796d]">
                        {formatDate(review.created_at)}
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedReview(review)}
                            className="border border-[#e5dfd4] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#76664d] transition hover:border-[#b08a4a]"
                          >
                            View
                          </button>

                          {review.status !== "approved" && (
                            <button
                              onClick={() =>
                                updateReviewStatus(review, "approved")
                              }
                              disabled={actionLoading === review.id}
                              className="bg-[#a17d43] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-white transition hover:bg-[#896938] disabled:opacity-50"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="text-[10px] uppercase tracking-[0.16em] text-[#aaa092]">
          ELARVYN · Fine Jewellery House · Reviews Administration
        </p>
      </div>

      {/* REVIEW DETAIL DRAWER */}
      {selectedReview && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            aria-label="Close review details"
            onClick={() => setSelectedReview(null)}
            className="absolute inset-0 bg-black/40"
          />

          <aside className="relative z-10 flex h-full w-full max-w-[520px] flex-col overflow-y-auto bg-[#fdfcf9] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e9e4da] px-6 py-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">
                  ELARVYN / MODERATION
                </p>
                <h2 className="mt-1 font-serif text-2xl">
                  Review Details
                </h2>
              </div>

              <button
                onClick={() => setSelectedReview(null)}
                className="flex h-9 w-9 items-center justify-center border border-[#e9e4da] text-lg text-[#71695e] hover:bg-white"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="flex-1 space-y-6 p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#92897c]">
                  Review #{selectedReview.id}
                </span>
                <StatusBadge status={selectedReview.status} />
              </div>

              <div className="border border-[#e9e4da] bg-white p-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#a17d43]">
                  Customer Rating
                </p>

                <div className="mt-3">
                  <Stars rating={Math.max(0, Math.min(5, Number(selectedReview.rating) || 0))} />
                </div>

                <h3 className="mt-5 font-serif text-xl">
                  {selectedReview.title || "Customer feedback"}
                </h3>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#62594d]">
                  {selectedReview.comment}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a17d43]">
                  Customer Information
                </h3>

                <div className="border border-[#e9e4da] bg-white p-4">
                  <p className="text-sm font-semibold">
                    {selectedReview.customer_name}
                  </p>
                  <p className="mt-1 text-xs text-[#898174]">
                    {selectedReview.customer_email || "No email available"}
                  </p>
                  <p className="mt-2 text-xs text-[#898174]">
                    Customer ID: {selectedReview.customer_id ?? "—"}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a17d43]">
                  Product Information
                </h3>

                <div className="border border-[#e9e4da] bg-white p-4">
                  <p className="text-sm font-semibold">
                    {selectedReview.product_name || "Product unavailable"}
                  </p>
                  <p className="mt-1 text-xs text-[#898174]">
                    Product ID: {selectedReview.product_id ?? "—"}
                  </p>
                </div>
              </div>

              <div className="border border-[#e9e4da] bg-white p-4">
                <div className="flex justify-between text-xs">
                  <span className="text-[#898174]">Submitted on</span>
                  <span className="font-medium">
                    {formatDate(selectedReview.created_at)}
                  </span>
                </div>

                <div className="mt-3 flex justify-between text-xs">
                  <span className="text-[#898174]">Verified purchase</span>
                  <span className="font-medium">
                    {Boolean(selectedReview.verified_purchase) ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            </div>

            {/* DRAWER ACTIONS */}
            <div className="space-y-3 border-t border-[#e9e4da] bg-white p-6">
              {selectedReview.status !== "approved" && (
                <button
                  onClick={() =>
                    updateReviewStatus(selectedReview, "approved")
                  }
                  disabled={actionLoading === selectedReview.id}
                  className="w-full bg-[#a17d43] px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-[#896938] disabled:opacity-50"
                >
                  Approve Review
                </button>
              )}

              {selectedReview.status !== "rejected" && (
                <button
                  onClick={() =>
                    updateReviewStatus(selectedReview, "rejected")
                  }
                  disabled={actionLoading === selectedReview.id}
                  className="w-full border border-[#e6d2cf] px-5 py-3 text-xs font-semibold uppercase tracking-widest text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                >
                  Reject Review
                </button>
              )}

              <button
                onClick={() => deleteReview(selectedReview)}
                disabled={actionLoading === selectedReview.id}
                className="w-full border border-[#e9e4da] px-5 py-3 text-xs font-semibold uppercase tracking-widest text-[#777066] transition hover:border-red-300 hover:text-red-700 disabled:opacity-50"
              >
                Delete Review
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

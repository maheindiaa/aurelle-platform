"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const API = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

type Campaign = {
  id: number;
  title: string;
  subtitle?: string;
  description?: string;
  media_type: "video" | "image" | "animation";
  video_url?: string;
  poster_image?: string;
  button_text?: string;
  button_url?: string;
  sort_order: number;
  status: "draft" | "published";
  placement: "hero" | "promotional";
  starts_at?: string;
  ends_at?: string;
};

type CsrfData = {
  name: string;
  hash: string;
};

const emptyForm = {
  title: "",
  subtitle: "",
  description: "",
  media_type: "video",
  button_text: "Discover Collection",
  button_url: "/collections",
  sort_order: "0",
  status: "draft",
  placement: "hero",
  starts_at: "",
  ends_at: "",
};

const inputClass =
  "mt-2 w-full border border-[#e5e0d6] bg-[#fcfbf9] px-4 py-3 text-sm text-[#29251f] outline-none transition focus:border-[#a17d43]";

const labelClass =
  "block text-xs font-medium text-[#625d54]";

export default function CampaignManagerPage() {
  const router = useRouter();

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [csrf, setCsrf] = useState<CsrfData | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingCampaignId, setEditingCampaignId] = useState<number | null>(null);
  const [existingMedia, setExistingMedia] = useState("");
  const [existingPoster, setExistingPoster] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");


  const [activeSection, setActiveSection] = useState<
    "hero" | "promotional"
  >("hero");

  const getCsrf = useCallback(async () => {
    const response = await fetch(`${API}/api/admin/csrf`, {
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Unable to get security token.");
    }

    const result = await response.json();
    setCsrf(result.csrf);
    return result.csrf as CsrfData;
  }, []);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [adminResponse, campaignResponse] = await Promise.all([
        fetch(`${API}/api/admin/me`, {
          credentials: "include",
          cache: "no-store",
        }),
        fetch(`${API}/api/admin/homepage/campaigns`, {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      if (
        adminResponse.status === 401 ||
        adminResponse.status === 403 ||
        campaignResponse.status === 401 ||
        campaignResponse.status === 403
      ) {
        router.replace("/admin/login");
        return;
      }

      if (!adminResponse.ok || !campaignResponse.ok) {
        throw new Error("Unable to load admin campaigns.");
      }

      const adminResult = await adminResponse.json();
      const campaignResult = await campaignResponse.json();

      if (adminResult.status !== "success") {
        router.replace("/admin/login");
        return;
      }

      setCampaigns(
        Array.isArray(campaignResult.data) ? campaignResult.data : []
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    getCsrf().catch(() => {
      setError("Backend connection failed. Check the CI4 server.");
    });

    loadCampaigns();
  }, [getCsrf, loadCampaigns]);

  function updateField(name: string, value: string) {
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function editCampaign(campaign: Campaign) {
    setEditingCampaignId(campaign.id);

    setForm({
      title: campaign.title || "",
      subtitle: campaign.subtitle || "",
      description: campaign.description || "",
      media_type: campaign.media_type || "video",
      button_text: campaign.button_text || "",
      button_url: campaign.button_url || "",
      sort_order: String(campaign.sort_order ?? 0),
      status: campaign.status || "draft",
      placement: campaign.placement || "hero",
      starts_at: campaign.starts_at
        ? campaign.starts_at.replace(" ", "T").slice(0, 16)
        : "",
      ends_at: campaign.ends_at
        ? campaign.ends_at.replace(" ", "T").slice(0, 16)
        : "",
    });

    setExistingMedia(campaign.video_url || "");
    setExistingPoster(campaign.poster_image || "");
    setMediaFile(null);
    setPosterFile(null);
    setError("");
    setMessage("");
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingCampaignId(null);
    setExistingMedia("");
    setExistingPoster("");
    setMediaFile(null);
    setPosterFile(null);
    setForm(emptyForm);
    setShowForm(false);
  }

  async function createCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!editingCampaignId && !mediaFile) {
      setError("Please select a campaign media file.");
      return;
    }

    setSaving(true);

    try {
      const token = await getCsrf();
      const body = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (value !== "") body.append(key, value);
      });

      body.append(token.name, token.hash);

      if (mediaFile) body.append("media_file", mediaFile);
      if (posterFile) body.append("poster_file", posterFile);

      const isEditing = editingCampaignId !== null;

      if (isEditing) {
        body.append("_method", "PUT");
      }

      const url = isEditing
        ? `${API}/api/admin/homepage/campaigns/${editingCampaignId}`
        : `${API}/api/admin/homepage/campaigns`;

      const response = await fetch(url, {
        method: "POST",
        credentials: "include",
        body,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        const validationErrors = result.errors
          ? Object.values(result.errors).join(" ")
          : "";

        throw new Error(
          validationErrors ||
            result.message ||
            (isEditing
              ? "Campaign update failed."
              : "Campaign creation failed.")
        );
      }

      setMessage(
        isEditing
          ? "Campaign updated successfully."
          : "Campaign created successfully."
      );

      cancelEdit();
      await loadCampaigns();
      await getCsrf();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save campaign."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleCampaignStatus(campaign: Campaign) {
    setError("");
    setMessage("");

    try {
      const token = await getCsrf();
      const newStatus =
        campaign.status === "published" ? "draft" : "published";

      const response = await fetch(
        `${API}/api/admin/homepage/campaigns/${campaign.id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": token.hash,
          },
          body: JSON.stringify({
            status: newStatus,
            [token.name]: token.hash,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Status update failed.");
      }

      setMessage(`Campaign changed to ${newStatus}.`);
      await loadCampaigns();
      await getCsrf();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update status."
      );
    }
  }

  async function deleteCampaign(id: number) {
    if (!window.confirm("Are you sure you want to delete this campaign?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const token = await getCsrf();

      const response = await fetch(
        `${API}/api/admin/homepage/campaigns/${id}`,
        {
          method: "DELETE",
          credentials: "include",
          headers: {
            "X-CSRF-TOKEN": token.hash,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Delete failed.");
      }

      setMessage("Campaign deleted successfully.");
      await loadCampaigns();
      await getCsrf();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete campaign."
      );
    }
  }

  const publishedCount = campaigns.filter(
    (campaign) => campaign.status === "published"
  ).length;

  const draftCount = campaigns.length - publishedCount;

  const stats = [
    {
      label: "Total Campaigns",
      value: campaigns.length,
      icon: "◇",
    },
    {
      label: "Published",
      value: publishedCount,
      icon: "✓",
    },
    {
      label: "Drafts",
      value: draftCount,
      icon: "○",
    },
  ];


  const heroCampaigns = campaigns.filter(
    (campaign) => (campaign.placement || "hero") === "hero"
  );

  const promotionalCampaigns = campaigns.filter(
    (campaign) => campaign.placement === "promotional"
  );

  const visibleCampaigns =
    activeSection === "hero" ? heroCampaigns : promotionalCampaigns;

  return (
    <div className="min-h-screen bg-[#f7f5f0] px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
      <div className="mx-auto max-w-[1500px]">

        {/* PAGE HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a17d43]">
              ELARVYN · CONTENT MANAGEMENT
            </p>

            <h1 className="font-serif text-3xl text-[#29251f] sm:text-4xl">
              Campaigns
            </h1>

            <p className="mt-2 text-sm text-[#89847b]">
              Manage homepage videos, images and promotional campaigns.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="inline-flex items-center gap-2 border border-[#e5dbcd] bg-white px-6 py-3 text-xs font-medium tracking-wider text-[#65594b] transition hover:border-[#b58b48] hover:text-[#96713a]"
            >
              View Store ↗
            </button>

            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  cancelEdit();
                } else {
                  cancelEdit();
                  setForm({ ...emptyForm, placement: activeSection });
                  setShowForm(true);
                }

                setError("");
                setMessage("");
              }}
              className="group inline-flex items-center gap-2 bg-[#b58b48] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-white transition hover:bg-[#96713a]"
            >
              <span className="inline-block text-base transition-transform duration-500 group-hover:rotate-180">
                +
              </span>
              {showForm ? "Close Form" : "Add Campaign"}
            </button>
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((item) => (
            <div
              key={item.label}
              className="border border-[#e9e4da] bg-white p-5 shadow-sm transition hover:border-[#c9a875] sm:p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium tracking-wide text-[#928b7f]">
                  {item.label}
                </p>

                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f6f1e7] text-lg text-[#a17d43]">
                  {item.icon}
                </span>
              </div>

              <p className="mt-4 font-serif text-3xl text-[#29251f]">
                {loading ? "—" : item.value}
              </p>
            </div>
          ))}
        </div>


        {/* CAMPAIGN SECTION TABS */}
        <div className="mb-7 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveSection("hero");
              cancelEdit();
            }}
            className={`border px-7 py-4 text-xs font-semibold tracking-[0.08em] transition ${
              activeSection === "hero"
                ? "border-[#b08a4a] bg-[#b08a4a] text-white"
                : "border-[#e0d8ca] bg-white text-[#625d54] hover:border-[#b08a4a]"
            }`}
          >
            Hero Campaigns ({heroCampaigns.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveSection("promotional");
              cancelEdit();
            }}
            className={`border px-7 py-4 text-xs font-semibold tracking-[0.08em] transition ${
              activeSection === "promotional"
                ? "border-[#b08a4a] bg-[#b08a4a] text-white"
                : "border-[#e0d8ca] bg-white text-[#625d54] hover:border-[#b08a4a]"
            }`}
          >
            Promotional Campaigns ({promotionalCampaigns.length})
          </button>
        </div>
          

        {/* ALERT MESSAGES */}
        {message && (
          <div className="mb-5 border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
          </div>
        )}

        {/* CREATE / EDIT FORM */}
        {showForm && (
          <form
            onSubmit={createCampaign}
            className="mb-8 border border-[#e9e4da] bg-white shadow-sm"
          >
            <div className="border-b border-[#eee9df] px-5 py-5 sm:px-7">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a17d43]">
                HOMEPAGE CONTENT
              </p>

              <h2 className="mt-2 font-serif text-2xl text-[#29251f]">
                {editingCampaignId
                  ? "Edit Campaign"
                  : "Create New Campaign"}
              </h2>

              <p className="mt-1 text-xs text-[#928b7f]">
                Configure campaign content, media and display settings.
              </p>
            </div>

            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">

              <label className={labelClass}>
                Campaign Title *
                <input
                  required
                  minLength={2}
                  maxLength={200}
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  className={inputClass}
                  placeholder="Timeless by Design"
                />
              </label>

              <label className={labelClass}>
                Subtitle
                <input
                  value={form.subtitle}
                  onChange={(e) => updateField("subtitle", e.target.value)}
                  className={inputClass}
                  placeholder="The Art of Fine Jewellery"
                />
              </label>

              <label className={labelClass}>
                Campaign Placement *
                <select
                  value={form.placement}
                  disabled={editingCampaignId !== null}
                  onChange={(e) => updateField("placement", e.target.value)}
                  className={inputClass}
                >
                  <option value="hero">Hero Campaign</option>
                  <option value="promotional">Promotional Campaign</option>
                </select>

                <span className="mt-2 block text-[10px] text-[#928b7f]">
                  Choose where this campaign will appear on the homepage.
                </span>
              </label>

              <label className={`${labelClass} sm:col-span-2`}>
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    updateField("description", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Campaign description..."
                />
              </label>

              <label className={labelClass}>
                Media Type *
                <select
                  value={form.media_type}
                  onChange={(e) => {
                    updateField("media_type", e.target.value);
                    setMediaFile(null);
                  }}
                  className={inputClass}
                >
                  <option value="video">Video (MP4 / WebM)</option>
                  <option value="image">Image (JPG / PNG / WebP)</option>
                  <option value="animation">GIF Animation</option>
                </select>
              </label>

              <label className={labelClass}>
                Campaign Status
                <select
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  className={inputClass}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </label>

              <label className={`${labelClass} sm:col-span-2`}>
                Main Media File *
                {editingCampaignId && existingMedia && (
                  <p className="mb-2 mt-1 text-xs text-[#a17d43]">
                    Existing media is retained unless you select a replacement.
                  </p>
                )}

                <input
                  key={form.media_type}
                  type="file"
                  required={!editingCampaignId}
                  accept={
                    form.media_type === "video"
                      ? "video/mp4,video/webm"
                      : form.media_type === "image"
                        ? "image/jpeg,image/png,image/webp"
                        : "image/gif"
                  }
                  onChange={(e) =>
                    setMediaFile(e.target.files?.[0] || null)
                  }
                  className={`${inputClass} file:mr-4 file:border-0 file:bg-[#b08a4a] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white`}
                />

                <span className="mt-2 block text-[10px] text-[#928b7f]">
                  Video max 100 MB. Images and GIFs max 100 MB at the controller level.
                </span>
              </label>

              <label className={`${labelClass} sm:col-span-2`}>
                Poster Image (Optional)
                {editingCampaignId && existingPoster && (
                  <p className="mb-2 mt-1 text-xs text-[#a17d43]">
                    An existing poster image is available.
                  </p>
                )}

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    setPosterFile(e.target.files?.[0] || null)
                  }
                  className={`${inputClass} file:mr-4 file:border-0 file:bg-[#b08a4a] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white`}
                />
              </label>

              <label className={labelClass}>
                Button Text
                <input
                  value={form.button_text}
                  onChange={(e) =>
                    updateField("button_text", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Discover Collection"
                />
              </label>

              <label className={labelClass}>
                Button URL
                <input
                  value={form.button_url}
                  onChange={(e) =>
                    updateField("button_url", e.target.value)
                  }
                  className={inputClass}
                  placeholder="/collections"
                />
              </label>

              <label className={labelClass}>
                Display Order
                <input
                  type="number"
                  min="0"
                  value={form.sort_order}
                  onChange={(e) =>
                    updateField("sort_order", e.target.value)
                  }
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                Start Date (Optional)
                <input
                  type="datetime-local"
                  value={form.starts_at}
                  onChange={(e) =>
                    updateField("starts_at", e.target.value)
                  }
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                End Date (Optional)
                <input
                  type="datetime-local"
                  value={form.ends_at}
                  onChange={(e) =>
                    updateField("ends_at", e.target.value)
                  }
                  className={inputClass}
                />
              </label>
            </div>

            {/* FORM ACTIONS */}
            <div className="flex flex-wrap gap-3 border-t border-[#eee9df] bg-[#fcfbf9] px-5 py-5 sm:px-7">
              <button
                type="submit"
                disabled={saving || !csrf}
                className="border border-[#b08a4a] bg-[#b08a4a] px-7 py-3 text-xs font-bold uppercase tracking-[0.15em] text-white transition hover:border-[#29251f] hover:bg-[#29251f] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingCampaignId
                    ? "Save Changes"
                    : "Save Campaign"}
              </button>

              <button
                type="button"
                onClick={cancelEdit}
                className="border border-[#e0d8ca] bg-white px-7 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#625d54] transition hover:border-[#a17d43] hover:text-[#a17d43]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* CAMPAIGN TABLE */}
        <div className="border border-[#e9e4da] bg-white shadow-sm">

          <div className="flex flex-col gap-3 border-b border-[#eee9df] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-serif text-xl text-[#29251f]">
                {activeSection === "hero" ? "Hero Campaigns" : "Promotional Campaigns"}
              </h2>

              <p className="mt-1 text-xs text-[#928b7f]">
                {visibleCampaigns.length} campaigns in this section.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                loadCampaigns();
                getCsrf().catch(() => {
                  setError("Unable to refresh security token.");
                });
              }}
              className="group inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#a17d43] transition hover:text-[#29251f] sm:text-right"
            >
              <span className="inline-block transition-transform duration-500 group-hover:rotate-180">
                ↻
              </span>
              Refresh Campaigns
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">

              <thead>
                <tr className="border-b border-[#eee9df] bg-[#faf9f6]">
                  {[
                    "Campaign",
                    "Media",
                    "Order",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#928b7f]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-16 text-center text-sm text-[#928b7f]"
                    >
                      Loading campaigns...
                    </td>
                  </tr>
                ) : visibleCampaigns.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center">
                      <p className="font-serif text-xl text-[#29251f]">
                        No campaigns yet
                      </p>

                      <p className="mt-2 text-sm text-[#928b7f]">
                        Create your first homepage campaign to get started.
                      </p>
                    </td>
                  </tr>
                ) : (
                  visibleCampaigns.map((campaign) => (
                    <tr
                      key={campaign.id}
                      className="border-b border-[#f0ede7] transition hover:bg-[#fcfbf8]"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-[#29251f]">
                          {campaign.title}
                        </p>

                        {campaign.subtitle && (
                          <p className="mt-1 max-w-[260px] truncate text-xs text-[#928b7f]">
                            {campaign.subtitle}
                          </p>
                        )}

                        <p className="mt-1 text-[10px] text-[#aaa398]">
                          Campaign ID: {campaign.id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex bg-[#f6f1e7] px-3 py-1 text-[10px] font-semibold tracking-wide text-[#a17d43]">
                          {campaign.media_type.charAt(0).toUpperCase() + campaign.media_type.slice(1)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-[#625d54]">
                        {campaign.sort_order}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-3 py-1 text-[10px] font-semibold tracking-wide ${
                            campaign.status === "published"
                              ? "bg-[#edf4ed] text-[#4c7659]"
                              : "bg-[#f5f0e5] text-[#a17d43]"
                          }`}
                        >
                          {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <button
                            type="button"
                            onClick={() => editCampaign(campaign)}
                            className="text-xs font-semibold tracking-wider text-[#a17d43] transition hover:text-[#29251f]"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleCampaignStatus(campaign)}
                            className="text-xs font-semibold tracking-wide text-[#625d54] transition hover:text-[#a17d43]"
                          >
                            {campaign.status === "published"
                              ? "Unpublish"
                              : "Publish"}
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteCampaign(campaign.id)}
                            className="text-xs font-semibold tracking-wide text-red-600 transition hover:text-red-800"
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

          <div className="flex flex-col justify-between gap-2 border-t border-[#eee9df] px-5 py-4 text-xs text-[#928b7f] sm:flex-row">
            <span>
              Showing {visibleCampaigns.length} campaigns
            </span>

            <span>
              ELARVYN · Homepage Content Management
            </span>
          </div>
        </div>

        <p className="mt-6 text-center text-[10px] uppercase tracking-[0.2em] text-[#aaa398]">
          ELARVYN · Fine Jewellery House · Administration
        </p>
      </div>
    </div>
  );
}

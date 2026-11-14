"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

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
  starts_at: "",
  ends_at: "",
};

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

  const getCsrf = useCallback(async () => {
    const response = await fetch(`${API}/api/admin/csrf`, {
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) throw new Error("Unable to get security token.");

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

      if (adminResponse.status === 401 || campaignResponse.status === 401) {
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

      setCampaigns(campaignResult.data || []);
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

        // CI4 method spoofing allows multipart FormData on PUT updates.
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
            (isEditing ? "Campaign update failed." : "Campaign creation failed.")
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

  return (
    <main className="min-h-screen bg-[#0d0c0a] text-[#eee9df]">
      <div className="flex min-h-screen">
        <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-[#51452f] bg-[#11100d] p-7">
          <div className="mb-12">
            <p className="font-serif text-2xl tracking-[0.2em] text-[#c6aa78]">
              ELARVYN
            </p>
            <p className="mt-2 text-[9px] tracking-[0.35em] text-[#8f8065]">
              ADMINISTRATION
            </p>
          </div>

          <p className="mb-4 text-[9px] tracking-[0.25em] text-[#827965]">
            MANAGEMENT
          </p>

          <div className="border-l-2 border-[#c6aa78] bg-[#272117] px-4 py-3 text-sm text-[#e1c99b]">
            Homepage Campaigns
          </div>

          <div className="mt-auto border-t border-[#51452f] pt-5">
            <p className="text-[10px] tracking-wider text-[#8f8065]">
              TIMELESS BY DESIGN.
            </p>
            <p className="mt-1 text-[10px] tracking-wider text-[#8f8065]">
              ETERNAL BY NATURE.
            </p>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-[#51452f] px-5 py-5 md:px-10">
            <div>
              <p className="text-[9px] tracking-[0.3em] text-[#a9946d]">
                ELARVYN / CONTENT
              </p>
              <h1 className="mt-2 font-serif text-xl md:text-2xl">
                Campaign Manager
              </h1>
            </div>

            <button
              onClick={() => router.push("/")}
              className="border border-[#65583f] px-4 py-2 text-[10px] tracking-wider text-[#c6aa78] hover:bg-[#272117]"
            >
              VIEW STORE ↗
            </button>
          </header>

          <div className="p-5 md:p-10">
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="border border-[#51452f] bg-[#15130f] p-5">
                <p className="text-[10px] tracking-widest text-[#a9946d]">
                  TOTAL CAMPAIGNS
                </p>
                <p className="mt-3 font-serif text-3xl">{campaigns.length}</p>
              </div>

              <div className="border border-[#51452f] bg-[#15130f] p-5">
                <p className="text-[10px] tracking-widest text-[#a9946d]">
                  PUBLISHED
                </p>
                <p className="mt-3 font-serif text-3xl">{publishedCount}</p>
              </div>

              <div className="border border-[#51452f] bg-[#15130f] p-5">
                <p className="text-[10px] tracking-widest text-[#a9946d]">
                  DRAFTS
                </p>
                <p className="mt-3 font-serif text-3xl">
                  {campaigns.length - publishedCount}
                </p>
              </div>
            </div>

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl">Homepage Content</h2>
                <p className="mt-1 text-xs text-[#918879]">
                  Manage hero videos, images and promotional campaigns.
                </p>
              </div>

              <button
                onClick={() => {
                   if (showForm) {
                       cancelEdit();
                   } else {
                       cancelEdit();
                       setShowForm(true);
                   }

                   setError("");
                   setMessage("");
                }}
                className="bg-[#c6aa78] px-5 py-3 text-[10px] font-semibold tracking-widest text-[#17130d] hover:bg-[#dfc696]"
              >
                {showForm ? "CLOSE FORM" : "+ ADD CAMPAIGN"}
              </button>
            </div>

            {message && (
              <div className="mb-5 border border-green-800 bg-green-950/30 p-4 text-sm text-green-300">
                {message}
              </div>
            )}

            {error && (
              <div className="mb-5 border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            {showForm && (
              <form
                onSubmit={createCampaign}
                className="mb-10 border border-[#65583f] bg-[#15130f] p-5 md:p-8"
              >
                <h3 className="mb-6 font-serif text-xl text-[#d9c59f]">
                    {editingCampaignId ? "Edit Homepage Campaign" : "Create Homepage Campaign"}
                </h3>

                <div className="grid gap-5 md:grid-cols-2">
                  <label className="text-xs text-[#c7b99d]">
                    Campaign Title *
                    <input
                      required
                      minLength={2}
                      maxLength={200}
                      value={form.title}
                      onChange={(e) => updateField("title", e.target.value)}
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white outline-none focus:border-[#c6aa78]"
                      placeholder="Timeless by Design"
                    />
                  </label>

                  <label className="text-xs text-[#c7b99d]">
                    Subtitle
                    <input
                      value={form.subtitle}
                      onChange={(e) => updateField("subtitle", e.target.value)}
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white outline-none focus:border-[#c6aa78]"
                      placeholder="The Art of Fine Jewellery"
                    />
                  </label>

                  <label className="text-xs text-[#c7b99d] md:col-span-2">
                    Description
                    <textarea
                      rows={3}
                      value={form.description}
                      onChange={(e) =>
                        updateField("description", e.target.value)
                      }
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white outline-none focus:border-[#c6aa78]"
                      placeholder="Campaign description..."
                    />
                  </label>

                  <label className="text-xs text-[#c7b99d]">
                    Media Type *
                    <select
                      value={form.media_type}
                      onChange={(e) => {
                        updateField("media_type", e.target.value);
                        setMediaFile(null);
                      }}
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white"
                    >
                      <option value="video">Video (MP4 / WebM)</option>
                      <option value="image">Image (JPG / PNG / WebP)</option>
                      <option value="animation">GIF Animation</option>
                    </select>
                  </label>

                  <label className="text-xs text-[#c7b99d]">
                    Campaign Status
                    <select
                      value={form.status}
                      onChange={(e) => updateField("status", e.target.value)}
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </label>

                  <label className="text-xs text-[#c7b99d] md:col-span-2">
                    Main Media File *
                    {editingCampaignId && existingMedia && (
                        <p className="mb-2 text-xs text-[#a9946d]">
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
                      className="mt-2 block w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-xs text-[#c7b99d] file:mr-4 file:border-0 file:bg-[#c6aa78] file:px-3 file:py-2 file:text-xs file:text-black"
                    />
                    <span className="mt-2 block text-[10px] text-[#827965]">
                      Video max 100 MB. Images and GIFs max 100 MB at the
                      controller level.
                    </span>
                  </label>

                  <label className="text-xs text-[#c7b99d] md:col-span-2">
                    Poster Image (optional)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        setPosterFile(e.target.files?.[0] || null)
                      }
                      className="mt-2 block w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-xs text-[#c7b99d] file:mr-4 file:border-0 file:bg-[#c6aa78] file:px-3 file:py-2 file:text-xs file:text-black"
                    />
                  </label>

                  <label className="text-xs text-[#c7b99d]">
                    Button Text
                    <input
                      value={form.button_text}
                      onChange={(e) =>
                        updateField("button_text", e.target.value)
                      }
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white"
                    />
                  </label>

                  <label className="text-xs text-[#c7b99d]">
                    Button URL
                    <input
                      value={form.button_url}
                      onChange={(e) =>
                        updateField("button_url", e.target.value)
                      }
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white"
                      placeholder="/collections"
                    />
                  </label>

                  <label className="text-xs text-[#c7b99d]">
                    Display Order
                    <input
                      type="number"
                      min="0"
                      value={form.sort_order}
                      onChange={(e) =>
                        updateField("sort_order", e.target.value)
                      }
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white"
                    />
                  </label>

                  <label className="text-xs text-[#c7b99d]">
                    Start Date (optional)
                    <input
                      type="datetime-local"
                      value={form.starts_at}
                      onChange={(e) =>
                        updateField("starts_at", e.target.value)
                      }
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white"
                    />
                  </label>

                  <label className="text-xs text-[#c7b99d]">
                    End Date (optional)
                    <input
                      type="datetime-local"
                      value={form.ends_at}
                      onChange={(e) => updateField("ends_at", e.target.value)}
                      className="mt-2 w-full border border-[#51452f] bg-[#0d0c0a] p-3 text-sm text-white"
                    />
                  </label>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={saving || !csrf}
                    className="bg-[#c6aa78] px-7 py-3 text-[10px] font-semibold tracking-widest text-black disabled:opacity-50"
                  >
                    {saving
                        ? "SAVING..."
                        : editingCampaignId
                            ? "SAVE CHANGES"
                            : "SAVE CAMPAIGN"}
                  </button>

                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="border border-[#65583f] px-7 py-3 text-[10px] tracking-widest text-[#c6aa78]"
                  >
                    CANCEL
                  </button>                   
                </div>
              </form>
            )}

            <div className="overflow-x-auto border border-[#51452f]">
              <table className="w-full min-w-[650px] text-left">
                <thead className="bg-[#1b1812] text-[10px] tracking-widest text-[#c6aa78]">
                  <tr>
                    <th className="p-4">CAMPAIGN</th>
                    <th className="p-4">MEDIA</th>
                    <th className="p-4">ORDER</th>
                    <th className="p-4">STATUS</th>
                    <th className="p-4">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#51452f] text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-[#a9946d]">
                        Loading campaigns...
                      </td>
                    </tr>
                  ) : campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-10 text-center">
                        <p className="font-serif text-xl text-[#d9c59f]">
                          No campaigns yet
                        </p>
                        <p className="mt-2 text-xs text-[#918879]">
                          Create your first homepage campaign to get started.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    campaigns.map((campaign) => (
                      <tr key={campaign.id} className="hover:bg-[#191710]">
                        <td className="p-4">
                          <p className="font-medium">{campaign.title}</p>
                          <p className="mt-1 text-xs text-[#918879]">
                            ID: {campaign.id}
                          </p>
                        </td>
                        <td className="p-4 text-xs uppercase text-[#bda477]">
                          {campaign.media_type}
                        </td>
                        <td className="p-4">{campaign.sort_order}</td>
                        <td className="p-4">
                          <span
                            className={
                              campaign.status === "published"
                                ? "text-green-400"
                                : "text-yellow-500"
                            }
                          >
                            {campaign.status}
                          </span>
                        </td>
                        <td className="p-4">
                            <div className="flex flex-wrap gap-3">
                                <button
                                onClick={() => editCampaign(campaign)}
                                className="text-xs text-[#c6aa78] hover:text-white"
                                >
                                 Edit
                                </button>

                                <button
                                onClick={() => toggleCampaignStatus(campaign)}
                                className="text-xs text-blue-400 hover:text-blue-300"
                                >
                                {campaign.status === "published" ? "Unpublish" : "Publish"}
                                </button>

                                <button
                                onClick={() => deleteCampaign(campaign.id)}
                                className="text-xs text-red-400 hover:text-red-300"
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

            <p className="mt-5 text-[10px] leading-5 text-[#827965]">
              Note: Campaign scheduling is stored by the backend. Published
              campaigns are eligible for display according to the public
              campaign API schedule.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

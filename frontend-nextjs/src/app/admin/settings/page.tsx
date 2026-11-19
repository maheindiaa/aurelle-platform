"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const AVATAR_KEY = "elarvyn_admin_avatar";
const presets = ["M", "✦", "♛", "◈"];

export default function AdminSettingsPage() {
  const [avatar, setAvatar] = useState("M");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setAvatar(localStorage.getItem(AVATAR_KEY) || "M");
  }, []);

  function saveAvatar(value: string) {
    setAvatar(value);
    localStorage.setItem(AVATAR_KEY, value);
    window.dispatchEvent(new Event("elarvyn-avatar-updated"));
    setMessage("Profile avatar updated successfully.");
  }

  function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      setMessage("Please select an image smaller than 1.5 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        saveAvatar(reader.result);
      }
    };

    reader.readAsDataURL(file);
  }

  return (
    <div className="min-h-screen bg-[#f5f2ec] px-5 py-8 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <p className="text-[10px] tracking-[0.25em] text-[#9a7955]">
          ELARVYN / CONFIGURATION
        </p>

        <h1 className="mt-2 font-serif text-3xl text-[#211912]">
          Admin Settings
        </h1>

        <p className="mt-2 text-sm text-[#857969]">
          Manage your account appearance and preferences.
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr]">
          <section className="border border-[#e4dbce] bg-white p-6">
            <p className="text-[10px] tracking-[0.2em] text-[#a17d54]">
              ACCOUNT APPEARANCE
            </p>

            <h2 className="mt-2 font-serif text-xl text-[#211912]">
              Profile Avatar
            </h2>

            <div className="mt-6 flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-[#c9a875]/50 bg-[#211912] text-3xl text-[#e7d1a9]">
                {avatar.startsWith("data:image") ? (
                  <img
                    src={avatar}
                    alt="Selected avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  avatar
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-[#30251b]">
                  Your selected avatar
                </p>
                <p className="mt-1 text-xs text-[#8d8173]">
                  Choose a preset or upload your own photo.
                </p>
              </div>
            </div>

            <p className="mt-7 text-xs font-medium tracking-wider text-[#766653]">
              CHOOSE AN AVATAR
            </p>

            <div className="mt-3 flex flex-wrap gap-3">
              {presets.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => saveAvatar(item)}
                  className={`flex h-14 w-14 items-center justify-center rounded-full border text-xl transition ${
                    avatar === item
                      ? "border-[#9b7548] bg-[#211912] text-[#e7d1a9]"
                      : "border-[#e2d8ca] bg-[#f8f5ef] text-[#8c704e] hover:border-[#b9986a]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="mt-7 border-t border-[#eee7dd] pt-6">
              <label className="block text-xs font-medium tracking-wider text-[#766653]">
                UPLOAD YOUR PHOTO
              </label>

              <label className="mt-3 flex cursor-pointer items-center justify-center border border-dashed border-[#c9a875] bg-[#faf8f4] px-5 py-5 text-center text-sm text-[#715b41] transition hover:bg-[#f5efe5]">
                <span>＋ Choose image from your device</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>

              <p className="mt-2 text-[11px] text-[#9a8e80]">
                JPG, PNG or WebP. Maximum file size: 1.5 MB.
              </p>
            </div>

            {message && (
              <p className="mt-5 text-xs text-[#80613d]">{message}</p>
            )}
          </section>

          <section className="border border-[#e4dbce] bg-white p-6">
            <p className="text-[10px] tracking-[0.2em] text-[#a17d54]">
              ACCOUNT MANAGEMENT
            </p>

            <h2 className="mt-2 font-serif text-xl text-[#211912]">
              Admin Account
            </h2>

            <div className="mt-6 space-y-3">
              <Link
                href="/admin/profile"
                className="flex items-center justify-between border border-[#eee7dd] p-4 transition hover:bg-[#faf8f4]"
              >
                <div>
                  <p className="text-sm font-medium text-[#30251b]">
                    My Profile
                  </p>
                  <p className="mt-1 text-xs text-[#8d8173]">
                    View your administrator information.
                  </p>
                </div>
                <span className="text-[#a17d54]">→</span>
              </Link>

              <Link
                href="/admin/settings/contact"
                className="flex items-center justify-between border border-[#eee7dd] p-4 transition hover:bg-[#faf8f4]"
              >
                <div>
                  <p className="text-sm font-medium text-[#30251b]">
                    Contact & Security
                  </p>
                  <p className="mt-1 text-xs text-[#8d8173]">
                    Manage registered email, mobile number and OTP verification.
                  </p>
                </div>
                <span className="text-[#a17d54]">→</span>
              </Link>

              <div className="border border-[#eee7dd] p-4">
                <p className="text-sm font-medium text-[#30251b]">
                  Login & Security
                </p>
                <p className="mt-1 text-xs text-[#8d8173]">
                  Password login and email OTP authentication are enabled.
                </p>
                <p className="mt-3 text-[10px] tracking-wider text-[#92754f]">
                  TWO-FACTOR AUTHENTICATOR SETTINGS — COMING LATER
                </p>
              </div>

              <div className="border border-[#eee7dd] p-4">
                <p className="text-sm font-medium text-[#30251b]">
                  Store Administration
                </p>
                <p className="mt-1 text-xs text-[#8d8173]">
                  ELARVYN Fine Jewellery House
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

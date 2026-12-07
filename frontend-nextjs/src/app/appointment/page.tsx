"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Header from "@/components/Header";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080"
).replace(/\/+$/, "");

type Store = {
  id: number | string;
  name: string;
  address: string;
  city: string;
  state?: string;
  postal_code?: string;
  distance_km?: number | null;
  same_city?: boolean;
  phone?: string;
  opening_hours?: string | Record<string, string> | null;
};

const experiences = [
  {
    id: "bridal_engagement",
    title: "Bridal & Engagement",
    description: "Discover jewellery for your most cherished moments.",
  },
  {
    id: "wedding_jewellery",
    title: "Wedding Jewellery",
    description: "Explore timeless pieces for your wedding celebrations.",
  },
  {
    id: "fine_jewellery",
    title: "Fine Jewellery",
    description: "Find a signature piece for every occasion.",
  },
  {
    id: "custom_design",
    title: "Custom Design",
    description: "Bring your personal jewellery vision to life.",
  },
  {
    id: "jewellery_consultation",
    title: "Jewellery Consultation",
    description: "Receive personalised guidance from our experts.",
  },
  {
    id: "jewellery_care",
    title: "Jewellery Care",
    description: "Get assistance with care and maintenance.",
  },
];

const timeSlots = [
  { value: "10:00", label: "10:00 AM" },
  { value: "11:00", label: "11:00 AM" },
  { value: "12:00", label: "12:00 PM" },
  { value: "13:00", label: "01:00 PM" },
  { value: "14:00", label: "02:00 PM" },
  { value: "15:00", label: "03:00 PM" },
  { value: "16:00", label: "04:00 PM" },
  { value: "17:00", label: "05:00 PM" },
  { value: "18:00", label: "06:00 PM" },
];

function getToday() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .split("T")[0];
}

export default function AppointmentPage() {
  const [location, setLocation] = useState("");

  const [coordinates, setCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState("");

  const [experience, setExperience] = useState("bridal_engagement");
  const [consultationMode, setConsultationMode] = useState("in_store");

  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [loadingStores, setLoadingStores] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submissionLock = useRef(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [bookingNumber, setBookingNumber] = useState("");
  const [locationPermissionMessage, setLocationPermissionMessage] =
    useState("");

  const selectedExperience = useMemo(
    () => experiences.find((item) => item.id === experience),
    [experience]
  );

  async function fetchStores(params: {
    city?: string;
    pincode?: string;
    latitude?: number;
    longitude?: number;
  }) {
    setLoadingStores(true);
    setError("");
    setSuccess("");
    setStores([]);
    setSelectedStore("");

    try {
      const query = new URLSearchParams();

      if (params.city) query.set("city", params.city);
      if (params.pincode) query.set("postal_code", params.pincode);

      if (params.latitude !== undefined) {
        query.set("latitude", String(params.latitude));
      }

      if (params.longitude !== undefined) {
        query.set("longitude", String(params.longitude));
      }

      const response = await fetch(
        `${API_BASE}/api/boutiques?${query.toString()}`
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Boutique search is currently unavailable."
        );
      }

      const storeData: Store[] = Array.isArray(result.data)
        ? result.data
        : [];

      setStores(storeData);

      if (storeData.length > 0) {
        // API order is preserved; the first result is auto-selected.
        setSelectedStore(String(storeData[0].id));

        setLocationPermissionMessage(
          `${storeData.length} ELARVYN boutique(s) found. The first available location is selected.`
        );
      } else {
        setLocationPermissionMessage(
          "No ELARVYN boutiques are currently listed for this location."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to find boutiques right now."
      );
    } finally {
      setLoadingStores(false);
    }
  }

  async function detectLocation() {
    setError("");
    setSuccess("");

    if (!navigator.geolocation) {
      setLocationPermissionMessage(
        "Location detection is not supported by this browser. Search manually."
      );
      return;
    }

    setLoadingLocation(true);
    setLocationPermissionMessage("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setCoordinates({ latitude, longitude });

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );

          if (!response.ok) {
            throw new Error("Unable to identify your city.");
          }

          const result = await response.json();
          const address = result.address || {};

          const city =
            address.city ||
            address.town ||
            address.village ||
            address.municipality ||
            address.county ||
            "";

          const pincode = address.postcode || "";

          const detectedLocation = [city, pincode]
            .filter(Boolean)
            .join(", ");

          setLocation(detectedLocation);

          await fetchStores({
            city: city || undefined,
            latitude,
            longitude,
          });
        } catch {
          setLocationPermissionMessage(
            "Location detected. Please enter your city or PIN code to find boutiques."
          );
        } finally {
          setLoadingLocation(false);
        }
      },
      () => {
        setLoadingLocation(false);
        setLocationPermissionMessage(
          "Location permission was not granted. Search by city or PIN code instead."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 300000,
      }
    );
  }

  useEffect(() => {
    detectLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleStoreSearch() {
    const value = location.trim();

    if (!value) {
      setError("Please enter your city or PIN code.");
      return;
    }

    setError("");
    setLocationPermissionMessage("");

    const isPinCode = /^[0-9]{6}$/.test(value);

    if (/\d/.test(value) && !isPinCode) {
      setError("Please enter a valid 6-digit PIN code or city name.");
      return;
    }

    // Manual city/PIN searches use the entered value, not stale GPS coordinates.
    setCoordinates(null);

    await fetchStores(
      isPinCode ? { pincode: value } : { city: value }
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // A ref blocks rapid repeated submits before React can re-render the button.
    if (submissionLock.current) return;

    setError("");
    setSuccess("");
    setBookingNumber("");

    if (consultationMode === "in_store" && !selectedStore) {
      setError("Please select an available boutique.");
      return;
    }

    if (!appointmentDate || !appointmentTime) {
      setError("Please select your preferred date and time.");
      return;
    }

    submissionLock.current = true;
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/api/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_name: fullName.trim(),
          customer_email: email.trim().toLowerCase(),
          customer_phone: phone.trim(),
          experience_type: experience,
          consultation_type: consultationMode,
          boutique_location_id:
            consultationMode === "in_store" ? Number(selectedStore) : null,
          appointment_date: appointmentDate,
          appointment_time: appointmentTime,
          customer_message: notes.trim(),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to submit your appointment request."
        );
      }

      setBookingNumber(result.data?.appointment_number || "");
      setSuccess(
        result.message ||
          "Your appointment request has been submitted successfully."
      );

      setFullName("");
      setEmail("");
      setPhone("");
      setNotes("");
      setAppointmentDate("");
      setAppointmentTime("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  const inputClass =
    "min-h-12 w-full border border-[#e5d9c8] bg-[#fcfaf7] px-4 text-[13px] text-[#211811] outline-none transition focus:border-[#ae8954] focus:ring-1 focus:ring-[#ae8954]/20";

  const cardClass =
    "border border-[#e5d9c8] bg-white p-5 sm:p-8 lg:p-9";

  return (
    <>
      <Header variant="inner" />

      <main className="min-h-screen bg-[#f7f2e9] text-[#211811] pt-[105px] sm:pt-[113px]">

        {/* BREADCRUMB */}
        <nav
          aria-label="Breadcrumb"
          className="border-b border-[#e8dfd2] bg-[#f7f2e9]"
        >
          <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-5 py-3 text-[12px] sm:px-8 lg:px-16">
            <Link
              href="/"
              className="text-[#827568] transition hover:text-[#a48658]"
            >
              Home
            </Link>

            <span className="text-[#b9a78e]">/</span>

            <span className="font-medium text-[#987443]">
              Book an Appointment
            </span>
          </div>
        </nav>

        {/* COMPACT PAGE INTRO - ONLY ONE INTRODUCTION */}
        <section className="mx-auto max-w-5xl px-5 pb-7 pt-8 text-center sm:pb-9 sm:pt-10">
          <p className="text-[12px] font-medium tracking-[0.25em] text-[#a48658]">
            THE ELARVYN EXPERIENCE
          </p>

          <h1 className="mt-3 font-serif text-3xl leading-tight text-[#211811] sm:text-4xl">
            Your Jewellery Journey Begins Here
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-[14px] leading-6 text-[#75685b]">
            Discover a personal jewellery consultation, thoughtfully
            tailored around your style and special moments.
          </p>
        </section>

        {/* APPOINTMENT FORM */}
        <section
          id="appointment-form"
          className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-16 sm:px-6 sm:pb-20"
        >
          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">

            {/* STEP 01 - EXPERIENCE */}
            <div className={cardClass}>
              <div className="mb-6">
                <p className="text-[12px] tracking-[0.2em] text-[#a48658]">
                  STEP 01
                </p>

                <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
                  Choose Your Experience
                </h2>

                <p className="mt-2 text-[13px] text-[#827568]">
                  What would you like to explore with us?
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {experiences.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setExperience(item.id)}
                    aria-pressed={experience === item.id}
                    className={`min-h-32 border p-5 text-left transition duration-200 ${
                      experience === item.id
                        ? "border-[#ae8954] bg-[#f8f1e6]"
                        : "border-[#e9e0d5] bg-white hover:border-[#c6a77a] hover:bg-[#fcfaf7]"
                    }`}
                  >
                    <span className="text-[14px] font-semibold">
                      {item.title}
                    </span>

                    <span className="mt-2 block text-[12px] leading-5 text-[#827568]">
                      {item.description}
                    </span>

                    <span
                      className={`mt-3 block text-[12px] font-medium ${
                        experience === item.id
                          ? "text-[#987443]"
                          : "text-transparent"
                      }`}
                    >
                      SELECTED ✓
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* STEP 02 - CONSULTATION MODE */}
            <div className={cardClass}>
              <p className="text-[12px] tracking-[0.2em] text-[#a48658]">
                STEP 02
              </p>

              <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
                Your Preferred Consultation
              </h2>

              <p className="mt-2 text-[13px] text-[#827568]">
                Choose how you would like to meet our jewellery specialists.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  {
                    value: "in_store",
                    title: "In-store Experience",
                    description: "Visit an ELARVYN boutique.",
                  },
                  {
                    value: "virtual",
                    title: "Virtual Consultation",
                    description: "Connect with our team online.",
                  },
                ].map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    onClick={() => setConsultationMode(item.value)}
                    aria-pressed={consultationMode === item.value}
                    className={`border p-5 text-left transition ${
                      consultationMode === item.value
                        ? "border-[#ae8954] bg-[#f8f1e6]"
                        : "border-[#e9e0d5] bg-white hover:border-[#c6a77a]"
                    }`}
                  >
                    <span className="text-[14px] font-semibold">
                      {item.title}
                    </span>

                    <span className="mt-2 block text-[12px] text-[#827568]">
                      {item.description}
                    </span>

                    {consultationMode === item.value && (
                      <span className="mt-3 block text-[12px] font-medium text-[#987443]">
                        SELECTED ✓
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* STEP 03 - LOCATION AND STORES */}
            {consultationMode === "in_store" && (
              <div className={cardClass}>
                <p className="text-[12px] tracking-[0.2em] text-[#a48658]">
                  STEP 03
                </p>

                <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
                  Find Your Nearest Boutique
                </h2>

                <p className="mt-2 text-[13px] leading-6 text-[#827568]">
                  Discover the nearest ELARVYN boutique and explore other
                  available locations in your city.
                </p>

                <button
                  type="button"
                  onClick={detectLocation}
                  disabled={loadingLocation}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 border border-[#b49360] px-5 text-[12px] font-semibold tracking-wide text-[#8c6e43] transition hover:bg-[#f8f1e6] disabled:opacity-60"
                >
                  <span>⌖</span>
                  {loadingLocation
                    ? "DETECTING LOCATION..."
                    : "USE MY CURRENT LOCATION"}
                </button>

                {/* CITY / PINCODE SEARCH */}
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <input
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleStoreSearch();
                      }
                    }}
                    placeholder="Enter city or 6-digit PIN code"
                    aria-label="Search boutique by city or PIN code"
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={handleStoreSearch}
                    disabled={loadingStores}
                    className="min-h-12 shrink-0 bg-[#211811] px-7 text-[12px] font-semibold tracking-widest text-white transition hover:bg-[#493425] disabled:opacity-60"
                  >
                    {loadingStores ? "SEARCHING..." : "FIND STORES"}
                  </button>
                </div>

                {locationPermissionMessage && (
                  <p className="mt-4 text-[12px] leading-5 text-[#8b765d]">
                    {locationPermissionMessage}
                  </p>
                )}

                {loadingStores && (
                  <p className="mt-6 text-[13px] text-[#827568]">
                    Finding boutiques near you...
                  </p>
                )}

                {/* AVAILABLE BOUTIQUES */}
                {!loadingStores && stores.length > 0 && (
                  <div className="mt-8">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-serif text-xl sm:text-2xl">
                        Available Boutiques
                      </h3>

                      <span className="text-[12px] text-[#827568]">
                        {stores.length} location(s) found
                      </span>
                    </div>

                    <p className="mb-4 text-[12px] leading-5 text-[#827568]">
                      Your nearest available boutique is selected
                      automatically. You can choose another location below.
                    </p>

                    <div className="grid gap-3 lg:grid-cols-2">
                      {stores.map((store, index) => {
                        const isSelected =
                          selectedStore === String(store.id);

                        return (
                          <button
                            type="button"
                            key={store.id}
                            onClick={() =>
                              setSelectedStore(String(store.id))
                            }
                            aria-pressed={isSelected}
                            className={`w-full border p-5 text-left transition ${
                              isSelected
                                ? "border-[#ae8954] bg-[#f8f1e6]"
                                : "border-[#e9e0d5] bg-white hover:border-[#c6a77a]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="text-[14px] font-semibold">
                                    {store.name}
                                  </h4>

                                  {index === 0 && (
                                    <span className="bg-[#e9dfcf] px-2 py-1 text-[12px] text-[#80623b]">
                                      NEAREST
                                    </span>
                                  )}
                                </div>

                                <p className="mt-2 text-[12px] leading-5 text-[#827568]">
                                  {store.address}
                                </p>

                                <p className="mt-1 text-[12px] text-[#827568]">
                                  {[
                                    store.city,
                                    store.state,
                                    store.postal_code,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </p>

                                {store.phone && (
                                  <p className="mt-2 text-[12px] text-[#827568]">
                                    {store.phone}
                                  </p>
                                )}

                                {store.opening_hours && (
                                  <p className="mt-2 text-[12px] text-[#987443]">
                                    {typeof store.opening_hours === "string"
                                      ? store.opening_hours
                                      : Object.entries(store.opening_hours)
                                          .map(([day, hours]) => `${day}: ${hours}`)
                                          .join(" · ")}
                                  </p>
                                )}
                              </div>

                              <div className="shrink-0 text-right">
                                {typeof store.distance_km === "number" && (
                                  <p className="text-[12px] text-[#987443]">
                                    {store.distance_km.toFixed(1)} km
                                  </p>
                                )}

                                <span className="mt-3 inline-block text-[12px] font-semibold text-[#987443]">
                                  {isSelected ? "SELECTED ✓" : "SELECT"}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {!loadingStores && stores.length === 0 && !error && (
                  <div className="mt-6 border border-dashed border-[#d8cbb9] p-6 text-center">
                    <p className="font-serif text-lg">
                      Discover an ELARVYN Boutique
                    </p>

                    <p className="mt-2 text-[12px] leading-5 text-[#827568]">
                      Enter your city or PIN code to find available
                      locations. Store listings will appear here when
                      configured.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* STEP 04 - DATE AND TIME */}
            <div className={cardClass}>
              <p className="text-[12px] tracking-[0.2em] text-[#a48658]">
                STEP 04
              </p>

              <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
                Select Date & Time
              </h2>

              <p className="mt-2 text-[13px] text-[#827568]">
                Choose your preferred appointment schedule.
              </p>

              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[12px] font-semibold">
                    PREFERRED DATE *
                  </label>

                  <input
                    type="date"
                    required
                    min={getToday()}
                    value={appointmentDate}
                    onChange={(event) =>
                      setAppointmentDate(event.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[12px] font-semibold">
                    PREFERRED TIME *
                  </label>

                  <select
                    required
                    value={appointmentTime}
                    onChange={(event) =>
                      setAppointmentTime(event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Select a time</option>

                    {timeSlots.map((slot) => (
                      <option key={slot.value} value={slot.value}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="mt-3 text-[12px] leading-5 text-[#827568]">
                Your selected time is a preference. Final confirmation
                depends on appointment availability.
              </p>
            </div>

            {/* STEP 05 - CUSTOMER DETAILS */}
            <div className={cardClass}>
              <p className="text-[12px] tracking-[0.2em] text-[#a48658]">
                STEP 05
              </p>

              <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
                Your Details
              </h2>

              <p className="mt-2 text-[13px] text-[#827568]">
                Let us know how we can reach you.
              </p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[12px] font-semibold">
                    FULL NAME *
                  </label>

                  <input
                    required
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    autoComplete="name"
                    placeholder="Your full name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[12px] font-semibold">
                    EMAIL ADDRESS *
                  </label>

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[12px] font-semibold">
                    PHONE NUMBER *
                  </label>

                  <input
                    type="tel"
                    required
                    pattern="[0-9()+ -]{10,16}"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-[12px] font-semibold">
                    CONSULTATION
                  </label>

                  <input
                    readOnly
                    value={selectedExperience?.title || ""}
                    className={`${inputClass} bg-[#f4efe7] text-[#827568]`}
                  />
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-[12px] font-semibold">
                  ANYTHING YOU WOULD LIKE US TO KNOW?
                </label>

                <textarea
                  rows={4}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Tell us about the jewellery you have in mind..."
                  className="w-full resize-y border border-[#e5d9c8] bg-[#fcfaf7] p-4 text-[13px] outline-none transition focus:border-[#ae8954] focus:ring-1 focus:ring-[#ae8954]/20"
                />
              </div>
            </div>

            {/* FEEDBACK */}
            {error && (
              <div
                role="alert"
                className="border border-red-200 bg-red-50 p-4 text-[13px] text-red-700"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="border border-green-200 bg-green-50 p-5 text-[13px] text-green-800"
              >
                <p className="font-semibold">{success}</p>

                {bookingNumber && (
                  <div className="mt-3 border-t border-green-200 pt-3">
                    <p className="text-[12px] tracking-wide">
                      YOUR APPOINTMENT REFERENCE
                    </p>
                    <p className="mt-1 text-lg font-semibold tracking-wide">
                      {bookingNumber}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard
                          .writeText(bookingNumber)
                          .catch(() => {
                            setError("Unable to copy the reference. Please copy it manually.");
                          });
                      }}
                      className="mt-2 text-[12px] font-semibold underline"
                    >
                      Copy Reference Number
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* SUBMIT */}
            <div className="pt-2 text-center">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-14 w-full max-w-md bg-[#211811] px-8 text-[12px] font-semibold tracking-[0.18em] text-white transition duration-300 hover:bg-[#493425] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? "SUBMITTING REQUEST..."
                  : "REQUEST AN APPOINTMENT →"}
              </button>

              <p className="mx-auto mt-4 max-w-lg text-[12px] leading-5 text-[#827568]">
                Submitting this form sends an appointment request. Your
                appointment is not confirmed until ELARVYN contacts you.
              </p>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}

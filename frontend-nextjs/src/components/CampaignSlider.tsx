"use client";

import { useEffect, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

type Campaign = {
  id: number;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  media_type: "video" | "image" | "animation";
  video_url?: string | null;
  poster_image?: string | null;
  mobile_video_url?: string | null;
  button_text?: string | null;
  button_url?: string | null;
};

function mediaUrl(path?: string | null) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export default function CampaignSlider({
  campaigns,
}: {
  campaigns: Campaign[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (campaigns.length <= 1) return;

    const timer = setInterval(() => {
      setActiveIndex((current) => (current + 1) % campaigns.length);
    }, 7000);

    return () => clearInterval(timer);
  }, [campaigns.length]);

  const goToPrevious = () => {
    setActiveIndex((current) =>
      current === 0 ? campaigns.length - 1 : current - 1
    );
  };

  const goToNext = () => {
    setActiveIndex((current) => (current + 1) % campaigns.length);
  };

  // Fallback hero when there are no published campaigns
  if (campaigns.length === 0) {
    return (
      <section className="hero">
        <video
          className="hero-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/images/hero-poster.jpg"
        >
          <source src="/videos/elarvyn-hero.mp4" type="video/mp4" />
        </video>

        <div className="hero-overlay" />

        <div className="hero-content">
          <span className="eyebrow">THE ART OF FINE JEWELLERY</span>
          <h1>
            Timeless by Design.
            <br />
            Eternal by Nature.
          </h1>
          <p>Gold | Diamonds | Precious Stones</p>
          <a href="/products" className="outline-button">
            Discover the Collection →
          </a>
        </div>

        <div className="hero-caption">
          ELARVYN — A CELEBRATION OF ETERNAL BEAUTY
        </div>
      </section>
    );
  }

  const campaign = campaigns[activeIndex];
  const src = mediaUrl(campaign.video_url);
  const poster = mediaUrl(campaign.poster_image);

  return (
    <section className="hero" aria-label="Featured campaigns">
      <div
        key={campaign.id}
        className="hero-video"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
        }}
      >
        {src && campaign.media_type === "video" ? (
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={poster || undefined}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          >
            {campaign.mobile_video_url && (
              <source
                src={mediaUrl(campaign.mobile_video_url)}
                type="video/mp4"
                media="(max-width: 768px)"
              />
            )}
            <source src={src} type="video/mp4" />
          </video>
        ) : src ? (
          <img
            src={src}
            alt={campaign.title}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : poster ? (
          <img
            src={poster}
            alt={campaign.title}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : null}
      </div>

      <div className="hero-overlay" />

      <div className="hero-content">
        <span className="eyebrow">THE ART OF FINE JEWELLERY</span>

        <h1>{campaign.title}</h1>

        {campaign.subtitle && <p>{campaign.subtitle}</p>}

        {campaign.description && <p>{campaign.description}</p>}

        {campaign.button_text && campaign.button_url && (
          <a href={campaign.button_url} className="outline-button">
            {campaign.button_text} →
          </a>
        )}
      </div>

      <div className="hero-caption">
        ELARVYN — A CELEBRATION OF ETERNAL BEAUTY
      </div>

      {campaigns.length > 1 && (
        <>
          <button
            type="button"
            onClick={goToPrevious}
            aria-label="Previous campaign"
            style={{
              position: "absolute",
              left: "20px",
              top: "50%",
              zIndex: 5,
              transform: "translateY(-50%)",
              width: "42px",
              height: "42px",
              border: "1px solid rgba(255,255,255,.65)",
              borderRadius: "50%",
              color: "#fff",
              background: "rgba(0,0,0,.35)",
              cursor: "pointer",
            }}
          >
            ‹
          </button>

          <button
            type="button"
            onClick={goToNext}
            aria-label="Next campaign"
            style={{
              position: "absolute",
              right: "20px",
              top: "50%",
              zIndex: 5,
              transform: "translateY(-50%)",
              width: "42px",
              height: "42px",
              border: "1px solid rgba(255,255,255,.65)",
              borderRadius: "50%",
              color: "#fff",
              background: "rgba(0,0,0,.35)",
              cursor: "pointer",
            }}
          >
            ›
          </button>

          <div
            style={{
              position: "absolute",
              bottom: "35px",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 5,
              display: "flex",
              gap: "10px",
            }}
          >
            {campaigns.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show campaign ${index + 1}`}
                aria-current={activeIndex === index}
                style={{
                  width: activeIndex === index ? "28px" : "9px",
                  height: "9px",
                  border: "none",
                  borderRadius: "20px",
                  background:
                    activeIndex === index ? "#c9a96e" : "#ffffff99",
                  cursor: "pointer",
                  transition: "all .3s ease",
                }}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  ProductImage,
  ProductVideo,
} from "@/types/store/product";
import { getMediaUrl } from "@/lib/store/media";

type Props = {
  name: string;
  featuredImage?: string | null;
  images?: ProductImage[];
  videos?: ProductVideo[];
};

type GalleryItem = {
  id: string;
  type: "image" | "video";
  src: string;
  thumbnail: string;
  alt: string;
};

export default function ProductGallery({
  name,
  featuredImage,
  images = [],
  videos = [],
}: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const items = useMemo<GalleryItem[]>(() => {
    const imageItems: GalleryItem[] = images
      .filter((item) => Boolean(item.image_path))
      .map((item) => ({
        id: `image-${item.id}`,
        type: "image",
        src: getMediaUrl(item.image_path),
        thumbnail: getMediaUrl(item.image_path),
        alt: item.alt_text || name,
      }));

    if (imageItems.length === 0 && featuredImage) {
      imageItems.push({
        id: "featured-image",
        type: "image",
        src: getMediaUrl(featuredImage),
        thumbnail: getMediaUrl(featuredImage),
        alt: name,
      });
    }

    const videoItems: GalleryItem[] = videos
      .filter(
        (video) =>
          video.status === "active" &&
          Boolean(video.video_url || video.video_path)
      )
      .map((video) => {
        const videoSrc = video.video_url
          ? getMediaUrl(video.video_url)
          : getMediaUrl(video.video_path);

        const thumbnail = video.thumbnail_path
          ? getMediaUrl(video.thumbnail_path)
          : imageItems[0]?.thumbnail || "";

        return {
          id: `video-${video.id}`,
          type: "video",
          src: videoSrc,
          thumbnail,
          alt: video.title || `${name} product video`,
        };
      });

    return [...imageItems, ...videoItems];
  }, [images, videos, featuredImage, name]);

  const activeItem = items[activeIndex];

  function selectItem(index: number) {
    setActiveIndex(index);
    setZoomed(false);
  }

  function previousItem() {
    setActiveIndex((current) =>
      current === 0 ? items.length - 1 : current - 1
    );
    setZoomed(false);
  }

  function nextItem() {
    setActiveIndex((current) =>
      current === items.length - 1 ? 0 : current + 1
    );
    setZoomed(false);
  }

  function closeLightbox() {
    setLightboxOpen(false);
    setZoomed(false);
  }

  useEffect(() => {
    if (!lightboxOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeLightbox();
      }

      if (event.key === "ArrowLeft" && items.length > 1) {
        previousItem();
      }

      if (event.key === "ArrowRight" && items.length > 1) {
        nextItem();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, items.length]);

  useEffect(() => {
    if (!lightboxOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxOpen]);

  if (!items.length) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-[#eee8de]">
        <span className="font-serif text-8xl text-[#a17c43]">
          E
        </span>
      </div>
    );
  }

  return (
    <div className="product-gallery w-full">
      {/* Main product image */}
      <div className="relative overflow-hidden bg-[#eee8de]">
        <div className="group relative aspect-[4/5] w-full">
          {activeItem.type === "image" ? (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Open product image in fullscreen"
              className="absolute inset-0 block h-full w-full cursor-zoom-in overflow-hidden"
            >
              <img
                src={activeItem.src}
                alt={activeItem.alt}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
              />

              <span className="absolute bottom-5 right-5 flex h-10 w-10 items-center justify-center border border-white/70 bg-[#211a14]/50 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="M15.5 15.5 21 21" />
                  <path d="M10.5 7v7M7 10.5h7" />
                </svg>
              </span>
            </button>
          ) : (
            <video
              key={activeItem.id}
              src={activeItem.src}
              poster={activeItem.thumbnail || undefined}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            >
              Your browser does not support video playback.
            </video>
          )}

          <span className="pointer-events-none absolute left-5 top-5 bg-[#f8f5ef]/90 px-4 py-2 text-[9px] tracking-[0.2em] text-[#8b7657]">
            ELARVYN EXCLUSIVE
          </span>

          {activeItem.type === "video" && (
            <span className="pointer-events-none absolute bottom-5 left-5 bg-[#211a14]/85 px-3 py-2 text-[9px] tracking-[0.2em] text-white">
              PRODUCT FILM
            </span>
          )}

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={previousItem}
                aria-label="Previous product image"
                className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/60 bg-[#211a14]/45 text-white backdrop-blur-sm transition hover:bg-[#211a14]/80"
              >
                <span className="text-xl">‹</span>
              </button>

              <button
                type="button"
                onClick={nextItem}
                aria-label="Next product image"
                className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/60 bg-[#211a14]/45 text-white backdrop-blur-sm transition hover:bg-[#211a14]/80"
              >
                <span className="text-xl">›</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Image thumbnails */}
      {items.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectItem(index)}
              aria-label={`View ${item.alt}`}
              aria-pressed={activeIndex === index}
              className={`group relative aspect-square overflow-hidden border transition-all duration-300 ${
                activeIndex === index
                  ? "border-[#a17c43] opacity-100"
                  : "border-transparent opacity-70 hover:border-[#d4c3a5] hover:opacity-100"
              }`}
            >
              {item.thumbnail ? (
                <img
                  src={item.thumbnail}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-[#e7dfd3]">
                  <span className="font-serif text-2xl text-[#a17c43]">
                    E
                  </span>
                </div>
              )}

              {item.type === "video" && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-xl text-white">
                  ▶
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <p className="mt-4 text-center text-[9px] tracking-[0.2em] text-[#958879]">
        CRAFTED TO BE TREASURED
      </p>

      {/* Fullscreen image viewer */}
      {lightboxOpen && activeItem.type === "image" && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#100d0a]/95 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Product image viewer"
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Close image viewer"
            className="absolute right-5 top-5 z-20 flex h-11 w-11 items-center justify-center border border-white/30 text-3xl text-white transition hover:border-[#c9a875] hover:text-[#c9a875]"
          >
            ×
          </button>

          <div className="absolute left-6 top-7 text-[10px] tracking-[0.2em] text-[#c9a875]">
            ELARVYN
          </div>

          <div
            className="relative flex h-full max-h-[90vh] w-full max-w-5xl items-center justify-center overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={activeItem.src}
              alt={activeItem.alt}
              draggable={false}
              className={`max-h-full max-w-full object-contain transition-transform duration-300 ${
                zoomed ? "scale-150 cursor-zoom-out" : "scale-100 cursor-zoom-in"
              }`}
              onClick={() => setZoomed((current) => !current)}
            />

            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3">
              <button
                type="button"
                onClick={() => setZoomed((current) => !current)}
                className="border border-white/30 px-5 py-3 text-xs tracking-wider text-white transition hover:border-[#c9a875] hover:text-[#c9a875]"
              >
                {zoomed ? "− ZOOM OUT" : "+ ZOOM IN"}
              </button>

              {items.length > 1 && (
                <span className="px-3 py-3 text-xs tracking-wider text-white/70">
                  {activeIndex + 1} / {items.length}
                </span>
              )}
            </div>

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={previousItem}
                  aria-label="Previous image"
                  className="absolute left-0 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/30 text-3xl text-white transition hover:border-[#c9a875] hover:text-[#c9a875]"
                >
                  ‹
                </button>

                <button
                  type="button"
                  onClick={nextItem}
                  aria-label="Next image"
                  className="absolute right-0 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/30 text-3xl text-white transition hover:border-[#c9a875] hover:text-[#c9a875]"
                >
                  ›
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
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

    // Fallback when image gallery is empty.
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

  const [activeIndex, setActiveIndex] = useState(0);

  const activeItem = items[activeIndex];

  if (!items.length) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-[#eee8de]">
        <span className="font-serif text-8xl text-[#a17c43]">E</span>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="relative overflow-hidden bg-[#eee8de]">
        <div className="aspect-[4/5] w-full">
          {activeItem.type === "image" ? (
            <img
              src={activeItem.src}
              alt={activeItem.alt}
              className="h-full w-full object-cover"
            />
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
        </div>

        <span className="absolute left-5 top-5 bg-[#f8f5ef]/90 px-4 py-2 text-[9px] tracking-[0.2em] text-[#8b7657]">
          ELARVYN EXCLUSIVE
        </span>

        {activeItem.type === "video" && (
          <span className="absolute bottom-5 left-5 bg-[#211a14]/85 px-3 py-2 text-[9px] tracking-[0.2em] text-white">
            PRODUCT FILM
          </span>
        )}
      </div>

      {items.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`View ${item.alt}`}
              aria-pressed={activeIndex === index}
              className={`relative aspect-square overflow-hidden border transition ${
                activeIndex === index
                  ? "border-[#a17c43]"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              {item.thumbnail ? (
                <img
                  src={item.thumbnail}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-[#e7dfd3]">
                  <span className="font-serif text-2xl">E</span>
                </div>
              )}

              {item.type === "video" && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-xl text-white">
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
    </div>
  );
}

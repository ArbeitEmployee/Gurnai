"use client";
/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, Link } from "@/lib/routing";
import {
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiShoppingBag,
} from "react-icons/fi";
import { optimizeCloudinaryUrl } from "../../utils/cloudinary";
import { fetchPublicCategories } from "../../utils/publicCategories";
import { dedupeRequest } from "../../utils/requestDedupe";

const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";

const normalizeLink = (link) => {
  const normalized = String(link || "").trim();
  if (!normalized || normalized === "#") return "/shop";
  return normalized;
};

const getFullImageUrl = (imagePath) => {
  if (!imagePath)
    return "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1600&q=80";
  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://") ||
    imagePath.startsWith("data:")
  ) {
    return optimizeCloudinaryUrl(imagePath, 1600);
  }
  if (imagePath.startsWith("/")) {
    return baseUrl ? `${baseUrl}${imagePath}` : imagePath;
  }
  return baseUrl
    ? `${baseUrl}/uploads/banners/${imagePath}`
    : `/uploads/banners/${imagePath}`;
};

const Banner = ({ onReady } = {}) => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  const fetchBanners = useCallback(async (signal) => {
    try {
      setLoading(true);
      const allBannersRes = await dedupeRequest(
        "banners:public:home",
        async () => {
          const response = await fetch(`${baseUrl}/banners/public?page=home`);
          return response.json();
        }
      );

      if (signal?.aborted) return;

      let allBanners = [];
      if (allBannersRes?.success && Array.isArray(allBannersRes.banners)) {
        allBanners = allBannersRes.banners;
      } else if (Array.isArray(allBannersRes)) {
        allBanners = allBannersRes;
      }

      const activeBanners = allBanners.filter((b) => b?.isActive !== false);

      // Only take hero banners for top slider (if none, take active banners)
      const heroes = activeBanners.filter((b) => b.type === "hero");
      const finalBanners = heroes.length > 0 ? heroes : activeBanners;

      if (finalBanners.length > 0) {
        setBanners(finalBanners);
      } else {
        setBanners([
          {
            title: "Sustainable Fashion & Modern Collection",
            buttonLink: "/shop",
            image:
              "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1600&q=80",
          },
          {
            title: "Super Flash Sale - Handcrafted Essentials",
            buttonLink: "/shop",
            image:
              "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=80",
          },
        ]);
      }
    } catch (err) {
      if (signal?.aborted) return;
      console.error("Error loading home banner:", err);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        onReady?.();
      }
    }
  }, [onReady]);

  useEffect(() => {
    const controller = new AbortController();
    fetchBanners(controller.signal);
    return () => controller.abort();
  }, [fetchBanners]);

  // Autoplay for the single main hero slider (every 6.5s)
  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev === banners.length - 1 ? 0 : prev + 1));
    }, 6500);
    return () => clearInterval(interval);
  }, [banners.length]);

  const currentBanner = banners[activeIndex] || banners[0];

  const handlePrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
  };

  const handleNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev === banners.length - 1 ? 0 : prev + 1));
  };

  return (
    <section className="w-full bg-transparent p-0 m-0">
      <div className="w-full p-0 sm:max-w-7xl sm:mx-auto sm:px-0 relative">
        {/* =========================================================================
            SINGLE MAIN HERO BANNER (100% Full-Width Single Banner Slider)
           ========================================================================= */}
        <div className="relative w-full overflow-hidden rounded-none sm:rounded-2xl bg-gray-100 shadow-none sm:shadow-sm group">
          {currentBanner && (
            <>
              {/* Full Banner Image (No Cropping) */}
              <img
                key={`banner-${activeIndex}`}
                src={getFullImageUrl(currentBanner.image)}
                alt={currentBanner.title || "Main Hero Banner"}
                className="w-full h-auto block select-none transition-transform duration-700 group-hover:scale-[1.01]"
              />

              {/* Clickable Overlay Link */}
              <Link
                to={normalizeLink(
                  currentBanner.buttonLink || currentBanner.link || "/shop"
                )}
                className="absolute inset-0 z-10 block"
                aria-label={currentBanner.title || "Shop Main Offer"}
              />

              {/* Banner Title Pill if available */}
              {currentBanner.title && (
                <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 z-20 pointer-events-none bg-black/60 backdrop-blur-sm text-white px-4 py-2 rounded-xl max-w-[85%] sm:max-w-[70%]">
                  <p className="text-xs sm:text-sm md:text-base font-bold truncate">
                    {currentBanner.title}
                  </p>
                </div>
              )}

              {/* Floating Prev / Next Arrow Controls */}
              {banners.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition opacity-0 group-hover:opacity-100 cursor-pointer shadow-md"
                    aria-label="Previous Slide"
                  >
                    <FiChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition opacity-0 group-hover:opacity-100 cursor-pointer shadow-md"
                    aria-label="Next Slide"
                  >
                    <FiChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Dots Pagination Indicator */}
              {banners.length > 1 && (
                <div className="absolute bottom-3 right-3 sm:bottom-6 sm:right-6 z-20 flex items-center gap-1.5 bg-black/35 backdrop-blur-xs px-2.5 py-1.5 rounded-full">
                  {banners.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveIndex(idx);
                      }}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === activeIndex
                          ? "w-6 bg-white"
                          : "w-2 bg-white/50 hover:bg-white/80"
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Banner;

"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "@/lib/routing";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { optimizeCloudinaryUrl } from "../../utils/cloudinary";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const getFullImageUrl = (imagePath) => {
  if (!imagePath) return "";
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

const normalizeLink = (banner) => {
  const category = banner?.category;
  if (category?._id) return `/shop?category=${category._id}`;
  if (category?.name) return `/shop?category=${encodeURIComponent(category.name)}`;
  return banner?.buttonLink || banner?.link || "/shop";
};

const OfferBannerSection = () => {
  const [offerBanners, setOfferBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const fetchOfferBanners = async () => {
      try {
        const res = await axios.get(`${baseUrl}/banners/public?type=promotional`);
        if (isMounted) {
          let list = res.data?.banners || [];
          if (list.length === 0) {
            const fallbackRes = await axios.get(
              `${baseUrl}/banners/public?type=offer`
            );
            list = fallbackRes.data?.banners || [];
          }
          const activeList = list.filter((b) => b?.isActive !== false);
          setOfferBanners(activeList);
        }
      } catch (err) {
        console.error("Failed to load offer banners:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchOfferBanners();
    return () => {
      isMounted = false;
    };
  }, []);

  // Autoplay for the offer banner slider
  useEffect(() => {
    if (offerBanners.length <= 1) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev === offerBanners.length - 1 ? 0 : prev + 1));
    }, 6000);
    return () => clearInterval(interval);
  }, [offerBanners.length]);

  if (loading || offerBanners.length === 0) {
    return null;
  }

  const currentBanner = offerBanners[activeIndex] || offerBanners[0];
  const imgUrl = getFullImageUrl(currentBanner?.image);
  const link = normalizeLink(currentBanner);

  const handlePrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev === 0 ? offerBanners.length - 1 : prev - 1));
  };

  const handleNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((prev) => (prev === offerBanners.length - 1 ? 0 : prev + 1));
  };

  return (
    <section className="w-full my-0 px-0 sm:my-10 sm:w-[min(1520px,calc(100%-3rem))] sm:max-w-7xl sm:mx-auto sm:px-4">
      {/* SINGLE FULL-WIDTH HERO OFFER BANNER SLIDER */}
      <div className="relative w-full sm:h-[280px] md:h-[340px] lg:h-[380px] rounded-none sm:rounded-2xl overflow-hidden shadow-none sm:shadow-sm group border-0 sm:border sm:border-gray-100 bg-gray-100">
        {imgUrl ? (
          <img
            key={`offer-${activeIndex}`}
            src={imgUrl}
            alt={currentBanner.title || "Offer Banner"}
            className="w-full h-auto sm:h-full sm:object-cover sm:object-center block select-none transition-transform duration-700 group-hover:scale-102"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-emerald-600 to-teal-800 flex items-center justify-center p-6 text-white text-center">
            <h3 className="text-xl font-bold">{currentBanner.title || "Special Deal"}</h3>
          </div>
        )}

        {/* Clickable Overlay Link */}
        <Link
          to={link}
          className="absolute inset-0 z-10 block"
          aria-label={currentBanner.title || "Shop Offer"}
        />

        {/* Title Badge / Action pill */}
        {currentBanner.title && (
          <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 z-20 pointer-events-none bg-black/60 backdrop-blur-sm text-white px-4 py-2 rounded-xl max-w-[85%] sm:max-w-[70%]">
            <p className="text-xs sm:text-sm md:text-base font-bold truncate">
              {currentBanner.title}
            </p>
          </div>
        )}

        {/* Floating Prev / Next Arrow Controls */}
        {offerBanners.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition opacity-0 group-hover:opacity-100 cursor-pointer shadow-md"
              aria-label="Previous Offer"
            >
              <FiChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition opacity-0 group-hover:opacity-100 cursor-pointer shadow-md"
              aria-label="Next Offer"
            >
              <FiChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Dots Pagination Indicator */}
        {offerBanners.length > 1 && (
          <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 z-20 flex items-center gap-1.5 bg-black/35 backdrop-blur-xs px-2.5 py-1.5 rounded-full">
            {offerBanners.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setActiveIndex(idx);
                }}
                aria-label={`Offer Slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === activeIndex
                    ? "w-6 bg-white"
                    : "w-2 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default OfferBannerSection;

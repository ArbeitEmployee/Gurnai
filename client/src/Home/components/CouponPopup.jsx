"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { FiX, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { optimizeCloudinaryUrl } from "../../utils/cloudinary";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;
const POPUP_DURATION_MS = 5000;

const getCouponImageUrl = (imagePath) => {
  const raw = String(imagePath || "").trim();
  if (!raw) return "";
  if (/^(https?:|data:|blob:)/i.test(raw)) {
    return optimizeCloudinaryUrl(raw, 1200);
  }
  const baseRoot = String(baseUrl || "").replace(/\/api\/?$/, "");
  return raw.startsWith("/") ? `${baseRoot}${raw}` : `${baseRoot}/${raw}`;
};

const COUPON_DISMISSED_KEY = "coupon_popup_dismissed_v1";

const CouponPopup = ({ enabled = true }) => {
  const [coupons, setCoupons] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  const dismissPopup = () => {
    setIsOpen(false);
    try {
      sessionStorage.setItem(COUPON_DISMISSED_KEY, "true");
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (!enabled) return undefined;

    try {
      if (sessionStorage.getItem(COUPON_DISMISSED_KEY)) return undefined;
    } catch {
      /* ignore */
    }

    let mounted = true;
    axios
      .get(`${baseUrl}/coupons/public`, { params: { _t: Date.now() } })
      .then((res) => {
        if (!mounted) return;
        const list = Array.isArray(res.data?.coupons) ? res.data.coupons : [];
        const withImages = list.filter((c) =>
          Boolean(String(c?.image || "").trim()),
        );
        if (withImages.length > 0) {
          setCoupons(withImages);
          setIsOpen(true);
        }
      })
      .catch(() => {
        // Ignore popup fetch errors silently
      });

    return () => {
      mounted = false;
    };
  }, [enabled]);

  // Auto-close after 5 seconds
  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => {
      dismissPopup();
    }, POPUP_DURATION_MS);

    const onKeyDown = (event) => {
      if (event.key === "Escape") dismissPopup();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  if (!isOpen || coupons.length === 0) {
    return null;
  }

  const currentCoupon = coupons[activeIndex] || coupons[0];
  const imgUrl = getCouponImageUrl(currentCoupon?.image);
  if (!imgUrl) return null;

  const handleCopyCode = async (e) => {
    e.stopPropagation();
    const code = String(currentCoupon?.code || "").trim();
    if (!code) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
      toast.success(`Coupon code "${code}" copied!`);
    } catch {
      toast.success(`Use coupon code: ${code}`);
    }
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev === 0 ? coupons.length - 1 : prev - 1));
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setActiveIndex((prev) => (prev >= coupons.length - 1 ? 0 : prev + 1));
  };

  return (
    <div
      onClick={dismissPopup}
      className="fixed inset-0 z-[125000] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Coupon Offer"
    >
      <div
        onClick={handleCopyCode}
        title={
          currentCoupon?.code
            ? `Click to copy ${currentCoupon.code}`
            : "Coupon Offer"
        }
        className="relative w-full max-w-lg sm:max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl cursor-pointer"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            dismissPopup();
          }}
          aria-label="Close coupon popup"
          className="absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow hover:bg-white hover:text-black transition cursor-pointer"
        >
          <FiX className="h-4 w-4" />
        </button>

        <img
          src={imgUrl}
          alt={currentCoupon?.code || "Coupon Offer"}
          className="w-full max-h-[80vh] object-contain block select-none"
        />

        {coupons.length > 1 ? (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous coupon"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-gray-800 shadow hover:bg-white transition"
            >
              <FiChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next coupon"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-gray-800 shadow hover:bg-white transition"
            >
              <FiChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
};

export default CouponPopup;

"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import axios from "axios";
import { useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { selectPublicSettings } from "../../store/publicSettingsSlice";
import { getFullImageUrl } from "../../utils/cloudinary";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;
const SLOT_COUNT = 6;

export default function BrandMarqueeSection() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const settings = useSelector(selectPublicSettings);

  const showBrandMarquee = settings?.storefront?.showBrandMarquee !== false;

  // Batch index in the brands array
  const [batchStartIndex, setBatchStartIndex] = useState(0);
  // How many brands are revealed so far in the current batch (0 to 5)
  const [revealedCount, setRevealedCount] = useState(0);
  // Whether the current batch is sliding out to the left
  const [isSlidingOut, setIsSlidingOut] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchBrands = async () => {
      try {
        const res = await axios.get(`${baseUrl}/brands/public`);
        if (isMounted) {
          const fetched = Array.isArray(res.data?.brands)
            ? res.data.brands
            : Array.isArray(res.data?.data?.brands)
            ? res.data.data.brands
            : [];
          setBrands(fetched);
        }
      } catch (err) {
        try {
          const fallbackRes = await axios.get(`${baseUrl}/brands`);
          if (isMounted) {
            const fallbackList = Array.isArray(fallbackRes.data?.brands)
              ? fallbackRes.data.brands
              : Array.isArray(fallbackRes.data?.data?.brands)
              ? fallbackRes.data.data.brands
              : [];
            setBrands(fallbackList);
          }
        } catch (fallbackErr) {
          if (isMounted) setBrands([]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchBrands();

    return () => {
      isMounted = false;
    };
  }, []);

  // Sequential Reveal & Slide Loop
  // 1. Initially section is empty (revealedCount = 0)
  // 2. Reveals 1 by 1 until 5 slots are filled
  // 3. Pauses shortly so user sees all 5
  // 4. Smoothly slides all 5 out to the left
  // 5. Clears and reveals the next 5 (or loops back to start)
  useEffect(() => {
    if (!brands || brands.length === 0) return;

    let timer;

    if (!isSlidingOut) {
      if (revealedCount < SLOT_COUNT) {
        // Reveal next brand one by one every 650ms
        timer = setTimeout(() => {
          setRevealedCount((prev) => prev + 1);
        }, 650);
      } else {
        // All 5 filled up! Hold for 2.2s then slide out smoothly to the left
        timer = setTimeout(() => {
          setIsSlidingOut(true);
        }, 2200);
      }
    } else {
      // During slide-out, wait for slide animation (600ms) then shift to next batch
      timer = setTimeout(() => {
        setBatchStartIndex((prev) => (prev + SLOT_COUNT) % brands.length);
        setRevealedCount(0);
        setIsSlidingOut(false);
      }, 650);
    }

    return () => clearTimeout(timer);
  }, [brands, revealedCount, isSlidingOut, batchStartIndex]);

  if (!showBrandMarquee || loading || brands.length === 0) {
    return null;
  }

  // Get current batch of 5 brands (circular loop)
  const currentBatch = Array.from({ length: SLOT_COUNT }).map((_, i) => {
    const brandIndex = (batchStartIndex + i) % brands.length;
    return brands[brandIndex];
  });

  return (
    <section className="relative w-full py-6 sm:py-8 bg-transparent overflow-hidden select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-4 sm:mb-5 flex items-center justify-between">
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Top Brands & Official Stores
          </h3>
        </div>

        {/* Brand Stage: 6 Slots Container */}
        <div className="overflow-hidden py-0">
            <motion.div
              animate={{
                x: isSlidingOut ? "-105%" : "0%",
                opacity: isSlidingOut ? 0 : 1,
              }}
              transition={{
                duration: 0.6,
                ease: [0.25, 1, 0.5, 1],
              }}
              className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4 md:gap-5 w-full min-h-[112px] sm:min-h-[128px]"
            >
              {currentBatch.map((brand, index) => {
                const isRevealed = index < revealedCount;
                const logo = getFullImageUrl(brand?.logoUrl, 320);
                const brandLink = `/shop?brand=${encodeURIComponent(brand?.name || "")}`;

                return (
                  <div
                    key={`slot-${index}-${brand?._id || brand?.name || index}`}
                    className="w-full flex items-center justify-center min-h-[112px] sm:min-h-[128px]"
                  >
                    <AnimatePresence>
                      {isRevealed && (
                        <motion.div
                          initial={{ scale: 0.6, opacity: 0, y: 15 }}
                          animate={{ scale: 1, opacity: 1, y: 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 300,
                            damping: 22,
                            mass: 0.8,
                          }}
                          className="w-full h-full"
                        >
                          <Link
                            href={brandLink}
                            className="group w-full h-28 sm:h-32 p-0 rounded-2xl overflow-hidden bg-transparent hover:-translate-y-1 transition-all duration-300 ease-out flex items-center justify-center cursor-pointer"
                            title={brand?.name}
                          >
                            {logo ? (
                              <img
                                src={logo}
                                alt={brand?.name || "Brand"}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                        ) : (
                          <span className="text-xs sm:text-sm md:text-base font-bold text-slate-800 group-hover:text-emerald-600 tracking-wide transition-colors whitespace-nowrap text-center truncate">
                            {brand?.name}
                          </span>
                        )}
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

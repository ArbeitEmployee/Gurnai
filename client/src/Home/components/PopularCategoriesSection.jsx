"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Link } from "@/lib/routing";
import { fetchPublicCategories, buildCategoryTree } from "../../utils/publicCategories";
import { getFullImageUrl } from "../../utils/cloudinary";
import { FiChevronRight } from "react-icons/fi";

const CIRCLE_BG_TINTS = [
  "bg-[#eef4ea]",
  "bg-[#f6f1e7]",
  "bg-[#ebf2f7]",
  "bg-[#f3eef7]",
  "bg-[#eaf4f0]",
  "bg-[#f7eef2]",
];

const PopularCategoriesSection = ({
  title = "Shop by category",
  subtitle = "Everything you need, neatly sorted",
  onReady,
}) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const data = await fetchPublicCategories();
        if (active && Array.isArray(data)) {
          setCategories(data);
        }
      } catch (err) {
        console.error("Failed to load categories:", err);
      } finally {
        if (active) {
          setLoading(false);
          onReady?.();
        }
      }
    };

    loadCategories();

    return () => {
      active = false;
    };
  }, [onReady]);

  // Root categories from hierarchical category tree (max 2 rows: up to 12 on desktop)
  const visibleCategories = useMemo(() => {
    if (!categories.length) return [];
    return buildCategoryTree(categories).slice(0, 12);
  }, [categories]);

  const getTwoRowVisibilityClass = (index) => {
    if (index < 4) return "flex";
    if (index < 6) return "hidden sm:flex";
    if (index < 8) return "hidden md:flex";
    return "hidden lg:flex";
  };

  if (loading) {
    return (
      <section className="py-6 sm:py-8 bg-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-5 sm:mb-6">
            <div>
              <div className="h-6 sm:h-7 w-44 bg-gray-200 rounded animate-pulse" />
              <div className="h-3.5 w-56 bg-gray-100 rounded animate-pulse mt-2" />
            </div>
            <div className="h-8 w-20 bg-emerald-50 rounded-full animate-pulse" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className={`bg-white rounded-2xl border border-gray-100 p-4 flex-col items-center animate-pulse ${getTwoRowVisibilityClass(idx)}`}
              >
                <div className="w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full bg-gray-100" />
                <div className="h-3.5 w-20 bg-gray-200 rounded mt-3" />
                <div className="h-3 w-14 bg-gray-100 rounded mt-1.5" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!visibleCategories.length) {
    return null;
  }

  return (
    <section className="py-6 sm:py-8 bg-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex items-start sm:items-center justify-between gap-4 mb-5 sm:mb-6">
          <div>
            <h2 className="text-xl sm:text-[26px] font-bold text-[#14181f] tracking-tight leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                {subtitle}
              </p>
            )}
          </div>

          <Link
            to="/shop"
            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#e9f5ee] hover:bg-[#daf0e3] text-[#1c6b3b] px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors"
          >
            <span>See all</span>
            <FiChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </Link>
        </div>

        {/* Category Grid (strictly 2 rows across all breakpoints) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
          {visibleCategories.map((mainCat, index) => {
            const imageUrl = mainCat.image ? getFullImageUrl(mainCat.image) : "";
            const circleBg = CIRCLE_BG_TINTS[index % CIRCLE_BG_TINTS.length];

            return (
              <Link
                key={mainCat._id}
                to={`/shop?category=${mainCat._id}`}
                title={mainCat.name}
                className={`group bg-white rounded-2xl border border-[#eceee9] shadow-[0_1px_4px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.06)] hover:border-emerald-200/80 hover:-translate-y-0.5 transition-all duration-200 px-3 py-4 sm:px-4 sm:py-5 flex-col items-center justify-start text-center ${getTwoRowVisibilityClass(index)}`}
              >
                {/* Circular Category Image */}
                <div
                  className={`w-[72px] h-[72px] sm:w-[82px] sm:h-[82px] rounded-full ${circleBg} p-1.5 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03]`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={mainCat.name}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-xs sm:text-sm font-bold text-gray-400 uppercase">
                        {mainCat.name?.slice(0, 2)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Category Name */}
                <span className="mt-2.5 sm:mt-3 text-xs sm:text-[13px] font-semibold text-[#1f2937] group-hover:text-[#1c6b3b] transition-colors leading-snug line-clamp-2">
                  {mainCat.name}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default PopularCategoriesSection;

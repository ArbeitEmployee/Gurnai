"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { Link } from "@/lib/routing";
import { fetchPublicCategories, buildCategoryTree } from "../../utils/publicCategories";
import { getFullImageUrl } from "../../utils/cloudinary";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

// Soft pastel background colors for the category image container like in the reference image
const BG_COLORS = [
  "bg-[#e5ecd6]", // Soft olive / green
  "bg-[#fde2d7]", // Soft peach / salmon
  "bg-[#e1edf6]", // Soft sky blue
  "bg-[#e0e7f5]", // Soft periwinkle
  "bg-[#f4e6d4]", // Soft bread / bakery gold
  "bg-[#ebdff4]", // Soft lilac / purple
  "bg-[#dcf4ed]", // Soft mint
  "bg-[#fae3ec]", // Soft blush
];

const PopularCategoriesSection = ({ title = "Popular Categories" }) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const scrollContainerRef = useRef(null);
  const controlsTimerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [sectionHovered, setSectionHovered] = useState(false);
  const [controlsActive, setControlsActive] = useState(false);

  const revealControls = () => {
    setControlsActive(true);
    if (controlsTimerRef.current) {
      clearTimeout(controlsTimerRef.current);
    }
    controlsTimerRef.current = setTimeout(() => {
      setControlsActive(false);
    }, 2500);
  };

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) {
        clearTimeout(controlsTimerRef.current);
      }
    };
  }, []);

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
        if (active) setLoading(false);
      }
    };

    loadCategories();

    return () => {
      active = false;
    };
  }, []);

  // Hierarchical category tree
  const categoryTree = useMemo(() => {
    if (!categories.length) return [];
    return buildCategoryTree(categories);
  }, [categories]);

  // Check scroll position to update arrow buttons and progress bar
  const updateScrollState = () => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);

    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll > 0) {
      setScrollProgress((scrollLeft / maxScroll) * 100);
    } else {
      setScrollProgress(0);
    }
  };

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [categoryTree]);

  const handleScroll = (direction) => {
    const el = scrollContainerRef.current;
    if (!el) return;

    revealControls();

    // Scroll by roughly the width of one card + gap
    const scrollAmount = el.clientWidth * 0.75;
    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  if (loading) {
    return (
      <section className="py-6 sm:py-8 bg-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-7 w-48 bg-gray-200 rounded animate-pulse mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white rounded-xl shadow-sm border border-gray-100 flex animate-pulse h-48 overflow-hidden"
              >
                <div className="w-1/2 h-full bg-gray-200" />
                <div className="w-1/2 p-4 space-y-2">
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!categoryTree.length) {
    return null;
  }

  const showControls = sectionHovered || controlsActive;

  return (
    <section
      onMouseEnter={() => setSectionHovered(true)}
      onMouseLeave={() => setSectionHovered(false)}
      onTouchStart={revealControls}
      className="py-6 sm:py-8 bg-transparent relative group/section"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Section Heading */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            {title}
          </h2>
          <Link
            to="/shop"
            className="text-sm font-medium text-gray-500 hover:text-gray-900 flex items-center gap-1 transition-colors"
          >
            All Categories
          </Link>
        </div>

        {/* Outer Carousel Container with wide padding on desktop so cards never go under arrow buttons */}
        <div className="relative px-0 sm:px-12 lg:px-14">
          {/* Left Arrow Button: Hidden by default, visible when hovering/interacting with category section */}
          {canScrollLeft && (
            <button
              onClick={() => handleScroll("left")}
              type="button"
              aria-label="Previous categories"
              className={`absolute -left-2 sm:left-0 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.18)] border border-gray-200 flex items-center justify-center text-gray-700 hover:text-gray-900 hover:bg-gray-50 transition-all duration-300 cursor-pointer ${
                showControls
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none group-hover/section:opacity-100 group-hover/section:pointer-events-auto"
              }`}
            >
              <FiChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          {/* Right Arrow Button: Hidden by default, visible when hovering/interacting with category section */}
          {canScrollRight && (
            <button
              onClick={() => handleScroll("right")}
              type="button"
              aria-label="Next categories"
              className={`absolute -right-2 sm:right-0 top-1/2 -translate-y-1/2 z-30 w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.18)] border border-gray-200 flex items-center justify-center text-gray-700 hover:text-gray-900 hover:bg-gray-50 transition-all duration-300 cursor-pointer ${
                showControls
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none group-hover/section:opacity-100 group-hover/section:pointer-events-auto"
              }`}
            >
              <FiChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          )}

          {/* Scrollable Categories Row */}
          <div
            ref={scrollContainerRef}
            onScroll={updateScrollState}
            className="flex gap-3 sm:gap-5 overflow-x-auto scroll-smooth no-scrollbar pb-3 pt-1"
            style={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {categoryTree.map((mainCat, index) => {
              const bgClass = BG_COLORS[index % BG_COLORS.length];
              const imageUrl = mainCat.image ? getFullImageUrl(mainCat.image) : "";

              // Extract sub-categories and sub-sub-categories linearly
              const directSubs = mainCat.children || mainCat.subcategories || [];
              const subItems = [];
              directSubs.forEach((sub) => {
                subItems.push({
                  _id: sub._id,
                  name: sub.name,
                });
                if (Array.isArray(sub.children) && sub.children.length > 0) {
                  sub.children.forEach((subSub) => {
                    subItems.push({
                      _id: subSub._id,
                      name: subSub.name,
                    });
                  });
                }
              });

              return (
                <div
                  key={mainCat._id}
                  className="w-[calc(50%-6px)] sm:w-[calc(50%-10px)] lg:w-[calc(25%-15px)] shrink-0 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow duration-300 flex flex-col sm:flex-row items-stretch overflow-hidden group/card sm:min-h-[170px]"
                >
                  {/* Top on Mobile / Left on Desktop: Image with ZERO padding */}
                  <Link
                    to={`/shop?category=${mainCat._id}`}
                    className={`w-full h-28 sm:h-auto sm:w-[45%] shrink-0 ${bgClass} p-0 m-0 relative overflow-hidden transition-transform duration-300 flex items-center justify-center`}
                  >
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={mainCat.name}
                        className="w-full h-full object-cover object-center group-hover/card:scale-105 transition-transform duration-300 block"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs font-semibold uppercase text-center p-2">
                        {mainCat.name?.slice(0, 3)}
                      </div>
                    )}
                  </Link>

                  {/* Bottom on Mobile / Right on Desktop: Category name and subcategories */}
                  <div className="w-full sm:w-[55%] p-3 sm:p-4 flex flex-col justify-start">
                    {/* Main Category */}
                    <Link
                      to={`/shop?category=${mainCat._id}`}
                      className="text-xs sm:text-base font-bold text-gray-900 hover:text-emerald-700 transition-colors line-clamp-1 mb-1.5 sm:mb-2.5 leading-snug"
                      title={mainCat.name}
                    >
                      {mainCat.name}
                    </Link>

                    {/* Subcategories & Sub-subcategories listed serially */}
                    <div className="flex flex-col gap-1 sm:gap-1.5 overflow-hidden">
                      {subItems.length > 0 ? (
                        subItems.slice(0, 5).map((sub, idx) => (
                          <Link
                            key={sub._id}
                            to={`/shop?category=${sub._id}`}
                            className={`text-[11px] sm:text-[13px] text-gray-500 hover:text-gray-900 transition-colors truncate ${
                              idx >= 2 ? "hidden sm:block" : "block"
                            }`}
                            title={sub.name}
                          >
                            {sub.name}
                          </Link>
                        ))
                      ) : (
                        <span className="text-[11px] sm:text-xs text-gray-400 italic">
                          Explore collection
                        </span>
                      )}

                      {subItems.length > 2 && (
                        <Link
                          to={`/shop?category=${mainCat._id}`}
                          className="text-[10px] font-medium text-emerald-600 hover:underline pt-0.5 sm:hidden"
                        >
                          +{subItems.length - 2} more
                        </Link>
                      )}

                      {subItems.length > 5 && (
                        <Link
                          to={`/shop?category=${mainCat._id}`}
                          className="text-[11px] font-medium text-emerald-600 hover:underline pt-0.5 hidden sm:inline"
                        >
                          +{subItems.length - 5} more
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Green Accent Progress Bar */}
          <div className="w-full h-[3px] bg-gray-100 rounded-full mt-4 overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(25, scrollProgress || 25)}%`,
                marginLeft: `${(scrollProgress * 0.75)}%`,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default PopularCategoriesSection;

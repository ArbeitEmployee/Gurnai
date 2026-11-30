"use client";

import React, { useMemo } from "react";
import { useNavigate } from "@/lib/routing";
import { getProductLink } from "../../utils/productUrl";
import { FiArrowRight } from "react-icons/fi";
import { useThemeColors } from "../../hooks/useThemeColors";
import LandingSectionProductCard from "./LandingSectionProductCard";

const MAX_PRODUCTS = 8;

const VARIANT_ACCENTS = {
  popular: {
    iconWrap: "bg-black text-white shadow-xs",
  },
  "hot-deals": {
    iconWrap: "bg-black text-white shadow-xs",
  },
  "best-selling": {
    iconWrap: "bg-black text-white shadow-xs",
  },
  featured: {
    iconWrap: "bg-black text-white shadow-xs",
  },
  latest: {
    iconWrap: "bg-black text-white shadow-xs",
  },
};

const ProductShowcaseSection = ({
  sectionId,
  products = [],
  title,
  badgeText = "",
  containerClassName = "mx-auto max-w-7xl px-4 sm:px-6",
  variant = "popular",
  icon: Icon,
  maxProducts = MAX_PRODUCTS,
}) => {
  const navigate = useNavigate();
  const { themeColor, buttonTextColor } = useThemeColors();

  const accent = VARIANT_ACCENTS[variant] || {
    iconWrap: "bg-black text-white shadow-xs",
  };

  // Safe product list — hard cap at maxProducts (default 8)
  const allProducts = useMemo(() => {
    const list = Array.isArray(products) ? products.filter(Boolean) : [];
    const limit = Number.isFinite(Number(maxProducts)) && Number(maxProducts) > 0
      ? Number(maxProducts)
      : MAX_PRODUCTS;
    return list.slice(0, limit);
  }, [products, maxProducts]);

  if (allProducts.length === 0) {
    return null;
  }

  return (
    <section
      id={sectionId}
      className="w-full bg-transparent py-8 sm:py-12"
    >
      <div className={containerClassName}>
        {/* Section Header: Left has Icon + Title, Right has View All */}
        <div className="mb-5 sm:mb-6 flex items-center justify-between gap-4 border-b border-slate-100 pb-4 sm:pb-5">
          {/* Title & Icon */}
          <div className="flex items-center gap-3 sm:gap-3.5">
            {Icon ? (
              <div
                className={`flex h-10 w-10 sm:h-11 sm:w-11 flex-shrink-0 items-center justify-center rounded-xl ${accent.iconWrap}`}
              >
                <Icon className="h-5 w-5 sm:h-5.5 sm:w-5.5" />
              </div>
            ) : null}
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900">
              {title}
            </h2>
          </div>

          {/* Clean View All Button */}
          <button
            type="button"
            onClick={() => navigate("/shop")}
            onMouseEnter={(e) => {
              if (themeColor) {
                e.currentTarget.style.backgroundColor = themeColor;
                e.currentTarget.style.borderColor = themeColor;
                e.currentTarget.style.color = buttonTextColor || "#ffffff";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "";
              e.currentTarget.style.borderColor = "";
              e.currentTarget.style.color = "";
            }}
            className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition cursor-pointer shrink-0"
          >
            <span>View All</span>
            <FiArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        {/* Product Grid - 4 cards per row */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
          {allProducts.map((product) => (
            <LandingSectionProductCard
              key={product?._id || product?.id}
              product={product}
              badgeText={badgeText}
              onViewDetails={(p) => navigate(getProductLink(p))}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProductShowcaseSection;

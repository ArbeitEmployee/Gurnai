"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "@/lib/routing";
import {
  FiHeart,
  FiShoppingBag,
  FiShoppingCart,
} from "react-icons/fi";
import { FaStar } from "react-icons/fa";
import { toast } from "react-hot-toast";
import {
  selectWishlistPendingIds,
  toggleWishlistItem,
} from "../../store/wishlistSlice";
import { createProductSnapshot } from "../../utils/productSnapshot";
import { setBuyNowItem } from "../../utils/buyNowStorage";
import { useCart } from "../../context/CartContext";
import { useThemeColors } from "../../hooks/useThemeColors";
import { getFullImageUrl } from "../../utils/cloudinary";
import { isProductOutOfStock } from "../../utils/publicProduct";
import {
  getDefaultSelectedVariants,
  getProductPricingForSelectedVariants,
  getSelectedVariantSignature,
  hasVariantOptionPricing,
  normalizeProductVariantDefinitions,
} from "../../utils/productVariants";
import { getProductLink } from "../../utils/productUrl";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const FallbackImage = ({ className, alt }) => (
  <div
    className={`${className} flex items-center justify-center bg-slate-100 text-slate-300`}
  >
    <svg
      className="h-8 w-8"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
    <span className="sr-only">{alt || "No image available"}</span>
  </div>
);

const ProductImage = ({ src, alt, className }) => {
  const [imgSrc, setImgSrc] = useState(getFullImageUrl(src, 800));
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setImgSrc(getFullImageUrl(src, 800));
    setHasError(false);
  }, [src]);

  const handleError = () => {
    setHasError(true);
    if (typeof src === "string" && src.startsWith("/uploads/products/")) {
      const altUrl = `${baseUrl}${src}`;
      if (altUrl !== imgSrc) {
        setImgSrc(altUrl);
        setHasError(false);
      }
    }
  };

  if (hasError || !imgSrc) {
    return <FallbackImage className={className} alt={alt} />;
  }

  return (
    <img
      src={imgSrc}
      alt={alt || "Product"}
      className={className}
      onError={handleError}
      loading="lazy"
      decoding="async"
    />
  );
};

const buildDiscountLabel = (pricing) => {
  if (!pricing?.hasDiscount) return "";
  const previous = Number(pricing.previousPrice || 0);
  const current = Number(pricing.currentPrice || 0);
  if (
    !Number.isFinite(previous) ||
    !Number.isFinite(current) ||
    previous <= current ||
    previous <= 0
  ) {
    return "";
  }
  const pct = Math.round(((previous - current) / previous) * 100);
  return pct > 0 ? `${pct}%` : "";
};

const formatPrice = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  return `৳${num.toLocaleString("en-BD")}`;
};

const useProductCardState = (product) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isCartItemPresent, toggleCartItem } = useCart();
  const { cartButtonColor, cartButtonHoverColor, cartButtonActiveColor } = useThemeColors();
  const wishlistItems = useSelector((state) => state.wishlist?.items || []);
  const wishlistPendingIds = useSelector(selectWishlistPendingIds);

  const variantDefinitions = useMemo(
    () => normalizeProductVariantDefinitions(product?.variants),
    [product?.variants],
  );

  const [selectedVariants, setSelectedVariants] = useState(() =>
    getDefaultSelectedVariants(variantDefinitions),
  );

  useEffect(() => {
    setSelectedVariants(getDefaultSelectedVariants(variantDefinitions));
  }, [variantDefinitions]);

  const pricing = useMemo(
    () => getProductPricingForSelectedVariants(product, selectedVariants),
    [product, selectedVariants],
  );

  const canQuickAddToCart = !hasVariantOptionPricing(variantDefinitions);
  const selectedVariantSignature = useMemo(
    () => getSelectedVariantSignature(selectedVariants),
    [selectedVariants],
  );

  const productId = String(product?._id || product?.id || "");
  const isWishlisted = useMemo(
    () =>
      wishlistItems.some(
        (item) => String(item?._id || item?.id || item?.productId) === productId,
      ),
    [wishlistItems, productId],
  );

  const wishlistLoading = wishlistPendingIds.includes(productId);

  const isInCart = useMemo(() => {
    if (typeof isCartItemPresent === "function") {
      return isCartItemPresent(
        productId,
        "",
        "",
        "",
        selectedVariantSignature,
      );
    }
    return false;
  }, [isCartItemPresent, productId, selectedVariantSignature]);

  const toggleWishlist = (e) => {
    e.stopPropagation();
    if (!productId) return;
    dispatch(toggleWishlistItem(createProductSnapshot(product)))
      .unwrap()
      .then((res) => {
        if (res?.isWishlisted) {
          toast.success("Added to wishlist");
        } else {
          toast.success("Removed from wishlist");
        }
      })
      .catch((err) => {
        toast.error(err || "Failed to update wishlist");
      });
  };

  const toggleProductCart = async (e) => {
    e.stopPropagation();
    if (!productId) return;

    if (!canQuickAddToCart) {
      navigate(getProductLink(product || { _id: productId }));
      return;
    }

    try {
      if (typeof toggleCartItem === "function") {
        await toggleCartItem(product, 1, "", "", {
          selectedVariants,
        });
      }
    } catch {
      toast.error("Failed to update cart");
    }
  };

  return {
    canQuickAddToCart,
    cartButtonActiveColor,
    cartButtonColor,
    cartButtonHoverColor,
    isInCart,
    isWishlisted,
    pricing,
    selectedVariants,
    toggleProductCart,
    toggleWishlist,
    wishlistLoading,
  };
};

const LandingSectionProductCard = ({
  product,
  badgeText,
  onViewDetails,
}) => {
  const navigate = useNavigate();
  const {
    canQuickAddToCart,
    isInCart,
    isWishlisted,
    pricing,
    selectedVariants,
    toggleProductCart,
    toggleWishlist,
    wishlistLoading,
  } = useProductCardState(product);

  const handleBuyNow = (e) => {
    e.stopPropagation();
    const id = product?._id || product?.id;
    if (!id) return;
    if (pricing.isTba || !canQuickAddToCart) {
      navigate(getProductLink(product || { _id: id }));
      return;
    }
    const defaultVariantLabel = Array.isArray(selectedVariants)
      ? selectedVariants
          .map((v) => String(v?.label || v?.value || "").trim())
          .filter(Boolean)
          .join(" | ")
      : "";
    setBuyNowItem({
      productId: id,
      product,
      quantity: 1,
      price: Number(pricing.currentPrice || 0),
      color: "",
      dimensions: "",
      variationId: "",
      variationLabel: defaultVariantLabel,
      selectedVariants: selectedVariants || [],
      image: product?.images?.[0] || product?.image || "",
      title: product?.title || "",
    });
    navigate("/checkout");
  };

  const productId = product?._id || product?.id;
  const discountLabel = buildDiscountLabel(pricing);
  const isOutOfStock = useMemo(() => isProductOutOfStock(product), [product]);
  const ratingValue = Number(product?.averageRating || product?.rating || 5.0);
  const totalReviews = Number(product?.reviewCount || product?.numReviews || 1);

  // Normalize all available product image URLs for hover interaction
  const imageList = useMemo(() => {
    const list = [];
    if (Array.isArray(product?.images) && product.images.length > 0) {
      product.images.forEach((img) => {
        const u = typeof img === "string" ? img : img?.url;
        if (u) list.push(u);
      });
    }
    if (list.length === 0 && product?.image) {
      list.push(product.image);
    }
    return list.length > 0 ? list : ["https://picsum.photos/seed/product/800/800"];
  }, [product?.images, product?.image]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const handleImageMouseMove = (e) => {
    if (imageList.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(
      0.9999,
      Math.max(0, (e.clientX - rect.left) / rect.width),
    );
    const nextIndex = Math.floor(ratio * imageList.length);
    if (nextIndex !== activeImageIndex) {
      setActiveImageIndex(nextIndex);
    }
  };

  const handleCardClick = (e) => {
    // If clicked on a button or an interactive element, do not trigger card navigation
    if (e.target.closest("button") || e.target.closest("a")) {
      return;
    }
    if (typeof onViewDetails === "function") {
      onViewDetails(product);
    } else if (productId) {
      navigate(getProductLink(product || { _id: productId }));
    }
  };

  const categoryName =
    (typeof product?.category === "object" && product?.category?.name) ||
    (typeof product?.category === "string" && product.category) ||
    product?.brand ||
    "";

  return (
    <article
      onClick={handleCardClick}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-gray-200/80 bg-white transition-all duration-200 hover:border-[#7bb561]/60 hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)]"
    >
      {/* Product Image Area - Clean 1:1 Square */}
      <div
        className="relative aspect-square w-full overflow-hidden bg-[#f8f9fa] flex items-center justify-center select-none"
        onMouseMove={handleImageMouseMove}
        onMouseLeave={() => setActiveImageIndex(0)}
      >
        {/* Top-Left Badges (Out of Stock & Discount) */}
        {(isOutOfStock || discountLabel) ? (
          <div className="absolute left-2.5 top-2.5 z-20 flex flex-col items-start gap-1 pointer-events-none">
            {isOutOfStock ? (
              <span className="inline-flex items-center rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-xs">
                Out of Stock
              </span>
            ) : null}
            {discountLabel ? (
              <span className="inline-flex items-center rounded-md bg-[#679a4d] px-2 py-0.5 text-[11px] font-bold text-white shadow-xs">
                -{discountLabel}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Right Floating Hover Actions (Wishlist + Add to Cart Icon) */}
        <div className="absolute right-2.5 top-2.5 z-30 flex flex-col items-center gap-1.5 opacity-0 translate-x-1.5 pointer-events-none transition-all duration-200 ease-out group-hover:opacity-100 group-hover:translate-x-0 group-hover:pointer-events-auto">
          {/* 1. Wishlist */}
          <button
            type="button"
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            onClick={toggleWishlist}
            disabled={wishlistLoading}
            title={isWishlisted ? "Remove from wishlist" : "Add to Wishlist"}
            className={`flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-gray-600 shadow-sm border border-gray-100 transition-all duration-150 hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer ${
              isWishlisted ? "text-rose-500 border-rose-200 bg-rose-50/95" : "hover:text-[#679a4d]"
            }`}
          >
            <FiHeart
              className={`h-4 w-4 ${isWishlisted ? "fill-rose-500 text-rose-500" : "stroke-[1.8]"}`}
            />
          </button>

          {/* 2. Add to Cart Icon */}
          <button
            type="button"
            aria-label={isInCart ? "Remove from cart" : "Add to cart"}
            onClick={toggleProductCart}
            title={isInCart ? "Added to Cart" : "Add to Cart"}
            className={`flex h-8 w-8 items-center justify-center rounded-full shadow-sm border transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer ${
              isInCart
                ? "bg-[#679a4d] border-[#679a4d] text-white"
                : "bg-white/95 border-gray-100 text-gray-600 hover:text-[#679a4d]"
            }`}
          >
            <FiShoppingCart className="h-4 w-4 stroke-[1.8]" />
          </button>
        </div>

        {/* Product Image Link */}
        <Link
          to={getProductLink(product || { _id: productId })}
          onClick={(e) => {
            e.stopPropagation();
            if (typeof onViewDetails === "function") {
              e.preventDefault();
              onViewDetails(product);
            }
          }}
          className="flex h-full w-full items-center justify-center p-0"
        >
          <ProductImage
            src={imageList[activeImageIndex] || imageList[0]}
            alt={product?.title}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {/* Minimal Bottom Progress Segment Indicator */}
        {imageList.length > 1 && (
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex h-1 w-full gap-1 px-3">
            {imageList.map((_, idx) => (
              <div
                key={idx}
                className={`h-full flex-1 rounded-full transition-all duration-200 ${
                  activeImageIndex === idx
                    ? "bg-[#679a4d]"
                    : "bg-black/15 group-hover:bg-black/25"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Product Content Details - Clean Storefront Layout */}
      <div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5 bg-white">
        <div>
          {/* Category + Compact Rating */}
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-semibold uppercase tracking-wide text-[#679a4d]">
              {categoryName || "Featured"}
            </span>
            <div className="flex items-center gap-1 shrink-0 text-gray-500 font-medium">
              <FaStar className="h-3 w-3 text-amber-400" />
              <span>{ratingValue.toFixed(1)}</span>
            </div>
          </div>

          {/* Product Title */}
          <Link
            to={getProductLink(product || { _id: productId })}
            onClick={(e) => {
              e.stopPropagation();
              if (typeof onViewDetails === "function") {
                e.preventDefault();
                onViewDetails(product);
              }
            }}
            className="mt-1.5 block text-[13.5px] sm:text-[14px] font-semibold leading-snug text-gray-800 transition-colors duration-150 group-hover:text-[#55853e] line-clamp-2 min-h-[2.45rem]"
            title={product?.title}
          >
            {product?.title}
          </Link>
        </div>

        {/* Price + Full-Width Add to Cart */}
        <div className="mt-2.5 pt-2 border-t border-gray-100">
          <div className="flex items-baseline gap-2 mb-2.5">
            <span className="text-[16px] sm:text-[17px] font-bold tracking-tight text-gray-900">
              {pricing.isTba ? "TBA" : formatPrice(pricing.currentPrice)}
            </span>
            {pricing.hasDiscount ? (
              <span className="text-[12px] font-medium text-gray-400 line-through">
                {formatPrice(pricing.previousPrice)}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleBuyNow}
            title="Buy Now"
            className="w-full flex h-9 items-center justify-center gap-1.5 rounded-lg border bg-[#679a4d] border-[#679a4d] text-white text-xs font-semibold transition-all duration-150 hover:bg-[#55853e] hover:border-[#55853e] active:scale-[0.98] cursor-pointer"
          >
            <FiShoppingBag className="h-3.5 w-3.5" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default LandingSectionProductCard;

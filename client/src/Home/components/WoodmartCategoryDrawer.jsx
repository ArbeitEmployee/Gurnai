"use client";

import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "@/lib/routing";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiX,
  FiChevronRight,
  FiChevronLeft,
  FiFolder,
  FiShoppingBag,
  FiPlus,
  FiMinus,
  FiArrowRight,
} from "react-icons/fi";
import axios from "axios";
import { getFullImageUrl } from "../../utils/cloudinary";
import { useCart } from "../../context/CartContext";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

// Product cache per category to avoid repeated network calls
const categoryProductCache = new Map();

const WoodmartCategoryDrawer = ({ isOpen, onClose, categories = [] }) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [activeCategory, setActiveCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productQuantities, setProductQuantities] = useState({});
  const sliderRef = useRef(null);
  const closeTimeoutRef = useRef(null);

  // Reset active category whenever drawer closes/opens
  useEffect(() => {
    if (!isOpen) {
      setActiveCategory(null);
      setProducts([]);
    }
  }, [isOpen]);

  // Clean timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  // Fetch products when activeCategory changes (up to 8 products so user can slide 5+ products)
  useEffect(() => {
    if (!activeCategory?._id) {
      setProducts([]);
      return;
    }

    const catId = activeCategory._id;

    if (categoryProductCache.has(catId)) {
      setProducts(categoryProductCache.get(catId));
      return;
    }

    let active = true;
    setLoadingProducts(true);

    axios
      .get(`${baseUrl}/products/public`, {
        params: { category: catId, limit: 10 },
      })
      .then((res) => {
        if (!active) return;
        const prods = Array.isArray(res.data?.products)
          ? res.data.products
          : Array.isArray(res.data)
          ? res.data
          : [];
        categoryProductCache.set(catId, prods);
        setProducts(prods);
      })
      .catch((err) => {
        console.error("Failed to load category products", err);
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, [activeCategory]);

  const handleQtyChange = (productId, delta) => {
    setProductQuantities((prev) => {
      const current = prev[productId] || 1;
      const next = Math.max(1, current + delta);
      return { ...prev, [productId]: next };
    });
  };

  const handleAddToCart = async (product, e) => {
    e.stopPropagation();
    const qty = productQuantities[product._id] || 1;
    await addToCart(product, qty);
  };

  const handleMouseEnterDrawer = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const handleMouseLeaveDrawer = () => {
    // 250ms soft grace period prevents sudden jerky close when cursor moves near edges
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      onClose();
    }, 280);
  };

  const scrollSlider = (direction) => {
    if (sliderRef.current) {
      const offset = direction === "left" ? -220 : 220;
      sliderRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  // Enable mouse wheel horizontal scrolling
  const handleSliderWheel = (e) => {
    if (sliderRef.current) {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        sliderRef.current.scrollLeft += e.deltaY;
      }
    }
  };

  // Mouse Drag to Scroll handlers
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = (e) => {
    if (!sliderRef.current) return;
    isDraggingRef.current = true;
    setIsDragging(true);
    startXRef.current = e.pageX - sliderRef.current.offsetLeft;
    scrollLeftRef.current = sliderRef.current.scrollLeft;
  };

  const handleMouseMove = (e) => {
    if (!isDraggingRef.current || !sliderRef.current) return;
    e.preventDefault();
    const x = e.pageX - sliderRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.5; // Drag speed multiplier
    sliderRef.current.scrollLeft = scrollLeftRef.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    isDraggingRef.current = false;
    setIsDragging(false);
  };

  if (!categories || categories.length === 0) return null;

  // Active category's subcategories (limit to maximum 4 buttons as requested)
  const allSubCategories =
    activeCategory?.children || activeCategory?.subcategories || [];
  const subCategories = allSubCategories.slice(0, 4);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop with ultra smooth fade */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            onClick={onClose}
            className="fixed inset-0 z-[140000] bg-black/45 backdrop-blur-[2px]"
          />

          {/* Drawer Container: ultra smooth pure slide in / slide out */}
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{
              type: "spring",
              damping: 30,
              stiffness: 280,
              mass: 0.8,
            }}
            onMouseEnter={handleMouseEnterDrawer}
            onMouseLeave={handleMouseLeaveDrawer}
            className={`fixed top-0 bottom-0 left-0 z-[140001] bg-white shadow-2xl flex font-sans overflow-hidden transition-[width] duration-300 ease-out ${
              activeCategory
                ? "w-full max-w-[660px] sm:max-w-[720px] md:max-w-[780px]"
                : "w-[260px] sm:w-[280px]"
            }`}
          >
            {/* ======================================================== */}
            {/* COLUMN 1: LEFT VERTICAL CATEGORY MENU                    */}
            {/* ======================================================== */}
            <div className="w-[260px] sm:w-[280px] shrink-0 border-r border-gray-100 flex flex-col bg-white">
              {/* Menu Header Button & Close */}
              <div className="p-3.5 pb-2 border-b border-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#7bb561] text-white font-bold text-xs uppercase tracking-wider shadow-2xs">
                  <span>☰</span>
                  <span>Categories</span>
                </div>
                {!activeCategory && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1 rounded-full text-gray-400 hover:text-black hover:bg-gray-100 transition"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Categories Navigation List */}
              <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
                {categories.map((cat) => {
                  const isActive = activeCategory?._id === cat._id;
                  const catImage = cat.image ? getFullImageUrl(cat.image) : "";

                  return (
                    <div
                      key={cat._id}
                      onMouseEnter={() => setActiveCategory(cat)}
                      onClick={() => setActiveCategory(cat)}
                      className={`flex items-center justify-between px-4 py-2.5 mx-2 my-0.5 rounded-xl cursor-pointer transition-colors duration-150 group select-none ${
                        isActive
                          ? "bg-[#7bb561]/12 text-[#5a9241] font-bold shadow-2xs"
                          : "text-gray-700 hover:bg-gray-50 hover:text-black font-medium"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {catImage ? (
                          <img
                            src={catImage}
                            alt={cat.name}
                            className="w-5 h-5 object-contain rounded shrink-0"
                          />
                        ) : (
                          <FiFolder
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? "text-[#7bb561]" : "text-gray-400"
                            }`}
                          />
                        )}
                        <span className="text-xs sm:text-[13px] truncate">
                          {cat.name}
                        </span>
                      </div>
                      <FiChevronRight
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                          isActive
                            ? "text-[#7bb561] translate-x-0.5"
                            : "text-gray-300 group-hover:text-gray-500"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Bottom Quick Link */}
              <div className="p-3 border-t border-gray-100 bg-gray-50/50">
                <Link
                  to="/shop"
                  onClick={onClose}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-black transition shadow-2xs"
                >
                  <span>All Products</span>
                  <FiArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* ======================================================== */}
            {/* COLUMN 2: RIGHT FLYOUT CONTENT PANEL (APPEARS ON HOVER)  */}
            {/* ======================================================== */}
            {activeCategory && (
              <div className="flex-1 flex flex-col bg-white overflow-y-auto custom-scrollbar relative min-w-0">
                {/* Top Close Button */}
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute top-3 right-3 z-10 w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-black flex items-center justify-center transition"
                  aria-label="Close"
                >
                  <FiX className="w-3.5 h-3.5" />
                </button>

                <div className="p-4 sm:p-5 space-y-4">
                  {/* Active Category Heading */}
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2.5 pr-8">
                    <Link
                      to={`/shop?category=${activeCategory._id}`}
                      onClick={onClose}
                      className="text-sm sm:text-base font-bold text-gray-900 hover:text-[#7bb561] transition-colors truncate"
                    >
                      {activeCategory.name}
                    </Link>
                    <Link
                      to={`/shop?category=${activeCategory._id}`}
                      onClick={onClose}
                      className="text-xs font-semibold text-[#7bb561] hover:underline shrink-0 ml-2"
                    >
                      View All
                    </Link>
                  </div>

                  {/* 1. SUBCATEGORIES AS BUTTON-TYPE CHIPS (ONE AFTER ANOTHER, MAX 4) */}
                  {subCategories.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {subCategories.map((sub) => (
                        <Link
                          key={sub._id}
                          to={`/shop?category=${sub._id}`}
                          onClick={onClose}
                          className="px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50/80 hover:bg-[#7bb561] hover:text-white hover:border-[#7bb561] text-xs font-semibold text-gray-700 transition-all duration-150 shadow-2xs hover:shadow"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* 2. PROMO BANNER: FULL IMAGE COVER (NO BUTTON, NO TEXT ON TOP) */}
                  {activeCategory.image ? (
                    <Link
                      to={`/shop?category=${activeCategory._id}`}
                      onClick={onClose}
                      className="block w-full h-28 sm:h-32 rounded-2xl overflow-hidden relative shadow-sm border border-gray-100 group"
                    >
                      <img
                        src={getFullImageUrl(activeCategory.image)}
                        alt={activeCategory.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </Link>
                  ) : (
                    <Link
                      to={`/shop?category=${activeCategory._id}`}
                      onClick={onClose}
                      className="block w-full h-24 rounded-2xl bg-[#dbe8d2] flex items-center justify-center text-xs font-bold text-[#5a9241] hover:bg-[#cee0c3] transition shadow-2xs"
                    >
                      Shop all {activeCategory.name} products →
                    </Link>
                  )}

                  {/* 3. PRODUCTS SLIDER SHELF (SHOWS UP TO 5+ PRODUCTS WITH SMOOTH SLIDE) */}
                  <div className="pt-1">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Popular in {activeCategory.name}
                      </span>
                      {products.length > 2 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => scrollSlider("left")}
                            className="w-6 h-6 rounded-full border border-gray-200 bg-white hover:bg-gray-100 flex items-center justify-center text-gray-600 transition"
                            title="Previous products"
                          >
                            <FiChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollSlider("right")}
                            className="w-6 h-6 rounded-full border border-gray-200 bg-white hover:bg-gray-100 flex items-center justify-center text-gray-600 transition"
                            title="Next products"
                          >
                            <FiChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {loadingProducts ? (
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        {[1, 2, 3].map((n) => (
                          <div
                            key={n}
                            className="w-[170px] sm:w-[185px] shrink-0 h-44 rounded-xl bg-gray-100 animate-pulse"
                          />
                        ))}
                      </div>
                    ) : products.length > 0 ? (
                      <div
                        ref={sliderRef}
                        onWheel={handleSliderWheel}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUpOrLeave}
                        className={`flex items-stretch gap-2.5 overflow-x-auto pb-2 scroll-smooth no-scrollbar cursor-grab active:cursor-grabbing select-none ${
                          isDragging ? "cursor-grabbing" : ""
                        }`}
                        style={{
                          scrollbarWidth: "none",
                          msOverflowStyle: "none",
                          WebkitOverflowScrolling: "touch",
                        }}
                      >
                        {products.slice(0, 5).map((prod) => {
                          const prodImg =
                            prod.image ||
                            (Array.isArray(prod.images) && prod.images[0]) ||
                            "";
                          const qty = productQuantities[prod._id] || 1;

                          return (
                            <div
                              key={prod._id}
                              className="w-[170px] sm:w-[185px] shrink-0 rounded-xl border border-gray-100 hover:shadow-md transition-shadow bg-white flex flex-col justify-between group overflow-hidden"
                            >
                              {/* Product Image: Zero padding, full bleed container */}
                              <div className="relative w-full h-24 bg-gray-50 flex items-center justify-center p-0 m-0 overflow-hidden">
                                {prodImg ? (
                                  <img
                                    src={getFullImageUrl(prodImg)}
                                    alt={prod.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 block"
                                  />
                                ) : (
                                  <FiShoppingBag className="w-6 h-6 text-gray-300" />
                                )}
                              </div>

                              {/* Title & Price */}
                              <div className="p-2 pb-0">
                                <Link
                                  to={`/product/${prod.slug || prod._id}`}
                                  onClick={onClose}
                                  className="text-xs font-semibold text-gray-800 hover:text-[#7bb561] line-clamp-2 block transition-colors leading-snug"
                                  title={prod.title}
                                >
                                  {prod.title}
                                </Link>
                                <p className="text-xs font-bold text-[#7bb561] mt-1">
                                  ৳{prod.price}
                                </p>
                              </div>

                              {/* Quantity & Add to Cart Controls */}
                              <div className="p-2 pt-1.5 flex items-center gap-1.5 mt-2 border-t border-gray-100">
                                <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-gray-50/60 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleQtyChange(prod._id, -1)}
                                    className="w-4 h-4 flex items-center justify-center text-gray-500 hover:text-black"
                                  >
                                    <FiMinus className="w-2 h-2" />
                                  </button>
                                  <span className="w-4 text-center text-[10px] font-bold text-gray-800">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleQtyChange(prod._id, 1)}
                                    className="w-4 h-4 flex items-center justify-center text-gray-500 hover:text-black"
                                  >
                                    <FiPlus className="w-2 h-2" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => handleAddToCart(prod, e)}
                                  className="flex-1 py-1 px-1 rounded-lg bg-[#7bb561] hover:bg-[#6ea655] text-white text-[10px] font-bold text-center transition truncate"
                                >
                                  + Cart
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-xs text-gray-400 bg-gray-50 rounded-xl">
                        No products listed in this category yet
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default WoodmartCategoryDrawer;

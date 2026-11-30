"use client";

import React from "react";
import { Link, useNavigate } from "@/lib/routing";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiShoppingBag, FiTrash2, FiPlus, FiMinus, FiArrowRight } from "react-icons/fi";
import { useCart } from "../../context/CartContext";
import { getFullImageUrl } from "../../utils/cloudinary";
import { clearBuyNowItem } from "../../utils/buyNowStorage";

const SideCartDrawer = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const {
    cartItems = [],
    cartCount = 0,
    updateCartItem,
    removeCartItem,
    getCartSubtotal,
  } = useCart();

  const subtotal = typeof getCartSubtotal === "function" ? getCartSubtotal() : 0;

  const handleQuantityChange = async (item, delta) => {
    const currentQty = Number(item.quantity) || 1;
    const newQty = currentQty + delta;
    const productId = item?.product?._id || item?.product?.id || item?.productId || item?._id;

    if (newQty <= 0) {
      await removeCartItem(
        productId,
        item?.color || "",
        item?.dimensions || "",
        item?.variationId || "",
        item?.selectedVariantSignature || "",
      );
    } else {
      await updateCartItem(
        productId,
        newQty,
        item?.color || "",
        item?.dimensions || "",
        item?.variationId || "",
        item?.selectedVariantSignature || "",
      );
    }
  };

  const handleRemove = async (item) => {
    const productId = item?.product?._id || item?.product?.id || item?.productId || item?._id;
    await removeCartItem(
      productId,
      item?.color || "",
      item?.dimensions || "",
      item?.variationId || "",
      item?.selectedVariantSignature || "",
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[140000] bg-black/50 backdrop-blur-[2px]"
          />

          {/* Side Drawer (Slides in from the right) */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3, ease: [0.25, 1, 0.5, 1] }}
            className="fixed top-0 bottom-0 right-0 z-[140001] w-full max-w-[360px] sm:max-w-[420px] bg-white shadow-2xl flex flex-col font-sans"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#7bb561] text-white">
              <div className="flex items-center gap-2">
                <FiShoppingBag className="w-5 h-5" />
                <span className="font-bold text-sm tracking-wider uppercase">
                  Shopping Cart
                </span>
                <span className="text-xs bg-white/25 text-white font-extrabold px-2 py-0.5 rounded-full">
                  {cartCount}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close cart"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 divide-y divide-gray-100 custom-scrollbar">
              {cartItems.length > 0 ? (
                cartItems.map((item, index) => {
                  const product = item.product || {};
                  const title = product.title || product.name || item.name || "Product";
                  const image = product.image || (Array.isArray(product.images) && product.images[0]) || item.image || "";
                  const imageUrl = image ? getFullImageUrl(image) : "";
                  const price = item.effectiveUnitPrice || item.price || product.price || 0;
                  const qty = item.quantity || 1;

                  return (
                    <div
                      key={item._id || `${item.productId}-${index}`}
                      className="py-4 first:pt-0 last:pb-0 flex gap-3.5 items-start group"
                    >
                      {/* Product Thumbnail */}
                      <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl bg-gray-50 border border-gray-100 overflow-hidden shrink-0 flex items-center justify-center p-1">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={title}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <FiShoppingBag className="w-6 h-6 text-gray-300" />
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/product/${product.slug || product._id || item.productId}`}
                          onClick={onClose}
                          className="text-xs sm:text-sm font-semibold text-gray-900 hover:text-[#7bb561] transition-colors line-clamp-1 block"
                        >
                          {title}
                        </Link>

                        {/* Variants info */}
                        {(item.color || item.dimensions || item.variantLabel) && (
                          <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                            {[item.color, item.dimensions, item.variantLabel].filter(Boolean).join(" • ")}
                          </p>
                        )}

                        <div className="flex items-center justify-between mt-2.5">
                          {/* Quantity control */}
                          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-gray-50/50">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item, -1)}
                              className="w-6 h-6 flex items-center justify-center text-gray-500 hover:text-black hover:bg-gray-100 transition"
                            >
                              <FiMinus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center text-xs font-bold text-gray-800">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item, 1)}
                              className="w-6 h-6 flex items-center justify-center text-gray-500 hover:text-black hover:bg-gray-100 transition"
                            >
                              <FiPlus className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Item Price */}
                          <div className="text-right">
                            <span className="text-xs sm:text-sm font-bold text-gray-900">
                              ৳{(price * qty).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        className="text-gray-300 hover:text-rose-500 p-1 transition-colors"
                        title="Remove product"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="py-16 text-center flex flex-col items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 mb-3">
                    <FiShoppingBag className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-bold text-gray-700">Your cart is empty</p>
                  <p className="text-xs text-gray-400 mt-1 max-w-[200px]">
                    Looks like you haven&apos;t added any products to your cart yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate("/shop");
                    }}
                    className="mt-5 px-5 py-2 rounded-full bg-[#7bb561] hover:bg-[#6fa555] text-white text-xs font-bold transition shadow-sm"
                  >
                    Start Shopping
                  </button>
                </div>
              )}
            </div>

            {/* Footer with Subtotal & Buttons */}
            {cartItems.length > 0 && (
              <div className="p-4 sm:p-5 border-t border-gray-100 bg-gray-50/50 space-y-3">
                {/* Subtotal row */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 font-medium">Subtotal</span>
                  <span className="text-base font-extrabold text-gray-900">
                    ৳{Number(subtotal || 0).toFixed(2)}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400">
                  Taxes and shipping calculated at checkout.
                </p>

                {/* View Cart Page Button */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate("/cart");
                    }}
                    className="w-full py-2.5 px-3 rounded-xl border border-gray-300 hover:border-gray-400 bg-white text-gray-800 text-xs font-bold text-center transition hover:bg-gray-50"
                  >
                    View Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearBuyNowItem();
                      onClose();
                      navigate("/checkout");
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#7bb561] hover:bg-[#6ea655] text-white text-xs font-bold text-center transition shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <span>Checkout</span>
                    <FiArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SideCartDrawer;

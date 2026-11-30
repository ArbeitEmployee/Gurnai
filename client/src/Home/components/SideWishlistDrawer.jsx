"use client";

import React, { useState } from "react";
import { Link, useNavigate } from "@/lib/routing";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiHeart, FiTrash2, FiShoppingCart, FiArrowRight } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { removeWishlistItem } from "../../store/wishlistSlice";
import { useCart } from "../../context/CartContext";
import { getFullImageUrl } from "../../utils/cloudinary";
import { toast } from "react-hot-toast";

const SideWishlistDrawer = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const items = useSelector((state) => state.wishlist.items || []);
  const { addToCart } = useCart();
  const [movingId, setMovingId] = useState("");

  const handleRemove = (productId) => {
    dispatch(removeWishlistItem(productId));
    toast.success("Removed from wishlist");
  };

  const handleMoveToCart = async (product) => {
    try {
      setMovingId(product._id || product.id);
      await addToCart(product, 1);
      dispatch(removeWishlistItem(product._id || product.id));
      toast.success("Moved to cart!");
    } catch (err) {
      toast.error("Could not add to cart");
    } finally {
      setMovingId("");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop with smooth fade */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 z-[140000] bg-black/45 backdrop-blur-[2px]"
          />

          {/* Side Drawer (Slides in smoothly from the right) */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 bottom-0 right-0 z-[140001] w-full max-w-[360px] sm:max-w-[420px] bg-white shadow-2xl flex flex-col font-sans"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#7bb561] text-white">
              <div className="flex items-center gap-2">
                <FiHeart className="w-5 h-5 fill-white/20" />
                <span className="font-bold text-sm tracking-wider uppercase">
                  My Wishlist
                </span>
                <span className="text-xs bg-white/25 text-white font-extrabold px-2 py-0.5 rounded-full">
                  {items.length}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close wishlist"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Wishlist Items List */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 custom-scrollbar">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center text-rose-400 mb-4">
                    <FiHeart className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-gray-800">
                    Your wishlist is empty
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-[220px]">
                    Explore our products and tap the heart icon to save your favorites!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate("/shop");
                    }}
                    className="mt-6 px-6 py-2.5 rounded-xl bg-[#7bb561] text-white font-bold text-xs uppercase tracking-wider hover:bg-[#6fa555] transition shadow-sm"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                items.map((item) => {
                  const prod = item.product || item;
                  const prodId = prod._id || prod.id || item.productId;
                  const prodImg =
                    prod?.images?.[0] || prod?.image || "";
                  const prodPrice = prod?.price || 0;
                  const isMoving = movingId === prodId;

                  return (
                    <div
                      key={prodId || item._id}
                      className="flex gap-3 pb-4 border-b border-gray-100 last:border-b-0 group"
                    >
                      {/* Product Thumbnail */}
                      <Link
                        to={`/product/${prod.slug || prodId}`}
                        onClick={onClose}
                        className="w-20 h-20 rounded-xl bg-gray-50 border border-gray-100 overflow-hidden shrink-0 block relative"
                      >
                        {prodImg ? (
                          <img
                            src={getFullImageUrl(prodImg, 200)}
                            alt={prod.title || "Product"}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                            <FiHeart className="w-6 h-6" />
                          </div>
                        )}
                      </Link>

                      {/* Product Details & Actions */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <Link
                              to={`/product/${prod.slug || prodId}`}
                              onClick={onClose}
                              className="text-xs sm:text-sm font-semibold text-gray-800 hover:text-[#7bb561] line-clamp-2 transition-colors"
                              title={prod.title}
                            >
                              {prod.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleRemove(prodId)}
                              className="text-gray-400 hover:text-rose-500 p-1 transition-colors shrink-0"
                              title="Remove item"
                            >
                              <FiTrash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p className="text-xs font-bold text-[#7bb561] mt-1">
                            ৳{prodPrice}
                          </p>
                        </div>

                        {/* Move to Cart Button */}
                        <div className="pt-2 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isMoving}
                            onClick={() => handleMoveToCart(prod)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#7bb561] hover:bg-[#6fa555] text-white text-xs font-bold transition shadow-2xs disabled:opacity-50"
                          >
                            <FiShoppingCart className="w-3.5 h-3.5" />
                            <span>{isMoving ? "Adding..." : "Add to Cart"}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer with Navigation Buttons */}
            {items.length > 0 && (
              <div className="p-5 border-t border-gray-100 bg-gray-50/60 space-y-2.5">
                {/* View Wishlist Full Page Button */}
                <Link
                  to="/wishlist"
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 text-gray-800 font-bold text-xs uppercase tracking-wider text-center block transition shadow-2xs"
                >
                  View Full Wishlist Page
                </Link>

                {/* View Cart Page Button */}
                <Link
                  to="/cart"
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl bg-gray-900 hover:bg-black text-white font-bold text-xs uppercase tracking-wider text-center flex items-center justify-center gap-2 transition shadow-2xs"
                >
                  <span>Go to Cart</span>
                  <FiArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SideWishlistDrawer;

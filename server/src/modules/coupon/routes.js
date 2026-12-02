// routes/couponRoutes.js
const express = require("express");
const {
  createCoupon,
  getCoupons,
  getPublicCoupons,
  applyCoupon,
  updateCoupon,
  deleteCoupon,
  uploadCouponImage,
} = require("./controller");
const auth = require("../../middlewares/auth.js");
const { optionalAuth } = auth;
const { upload, handleMulterError } = require("../../middlewares/upload.js");

const router = express.Router();

// Public routes
router.get("/public", getPublicCoupons);
router.post("/apply", optionalAuth, applyCoupon);

// Admin routes
router.post(
  "/image-upload",
  auth,
  upload.single("image"),
  handleMulterError,
  uploadCouponImage,
);
router.post("/", auth, createCoupon);
router.get("/", auth, getCoupons);
router.put("/:id", auth, updateCoupon);
router.delete("/:id", auth, deleteCoupon);

module.exports = router;

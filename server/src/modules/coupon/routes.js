// routes/couponRoutes.js
const express = require("express");
const {
  createCoupon,
  getCoupons,
  applyCoupon,
  updateCoupon,
  deleteCoupon,
  uploadCouponImage,
} = require("./controller");
const auth = require("../../middlewares/auth.js");
const { upload, handleMulterError } = require("../../middlewares/upload.js");

const router = express.Router();

// Public route
router.post("/apply", applyCoupon);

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

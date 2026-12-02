// coupon/controller.js
// Thin HTTP layer: delegates each handler to the service layer.
const service = require("./services/couponCore.service.js");

const {
  applyCoupon,
  createCoupon,
  getCoupons,
  getPublicCoupons,
  updateCoupon,
  deleteCoupon,
  uploadCouponImage,
} = service;

module.exports = {
  applyCoupon,
  createCoupon,
  getCoupons,
  getPublicCoupons,
  updateCoupon,
  deleteCoupon,
  uploadCouponImage,
};

// routes/orderRoutes.js
const express = require("express");
const {
  createOrder,
  getOrder,
  updateOrderStatus,
  updatePaymentStatus,
  cancelOrder,
  deleteOrder,
  cancelTrackedOrder,
  reviewCancellationRequest,
  submitReturnRequest,
  reviewReturnRequest,
  getUserOrders,
  guestCheckout,
  getAllOrders, // NEW
  getAdminProductReports,
  trackOrder, // NEW
  searchOrders, // NEW
  generateCourierConsignment,
  handleCourierWebhook,
  handleGatewayPaymentCallback,
  syncCourierTracking,
  getCourierLabel,
  getAdminCustomerInsights,
  createAdminOrder,
  createExchangeOrder,
  setOrderDeliverySchedule,
} = require("./controller");
const auth = require("../../middlewares/auth.js");

const router = express.Router();

// Public routes
router.post("/guest-checkout", guestCheckout);
router.get("/payments/:provider/callback", handleGatewayPaymentCallback);
router.post("/payments/:provider/callback", handleGatewayPaymentCallback);
router.get("/courier/webhook", handleCourierWebhook);
router.post("/courier/webhook", handleCourierWebhook);
router.get("/courier/:provider/webhook", handleCourierWebhook);
router.post("/courier/:provider/webhook", handleCourierWebhook);
router.get("/track/:orderNumber", trackOrder); // NEW - Public tracking
router.patch("/track/:orderNumber/cancel", cancelTrackedOrder);
router.post("/track/:orderNumber/return", submitReturnRequest);
router.get("/search", searchOrders); // NEW - Search for navbar

// All other routes require auth
router.use(auth);

// User routes
router.post("/", createOrder);
router.get("/user", getUserOrders);
router.get("/:id", getOrder);
router.patch("/:id/cancel", cancelOrder);
router.post("/:id/return", submitReturnRequest);

// Admin routes
// Prevent any caching on admin order management endpoints (critical for production/proxies/CDNs)
router.use("/admin", (req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  res.set("Surrogate-Control", "no-store");
  next();
});

router.get("/admin/all", getAllOrders); // NEW - Admin order list
router.get("/admin/product-reports", getAdminProductReports);
router.patch("/admin/:id/status", updateOrderStatus); // UPDATED - Admin status update
router.patch("/admin/:id/schedule", setOrderDeliverySchedule);
router.patch("/admin/:id/payment-status", updatePaymentStatus);
router.patch("/admin/:id/cancellation", reviewCancellationRequest);
router.patch("/admin/:id/return", reviewReturnRequest);
router.delete("/admin/:id", deleteOrder);
router.post("/admin/customer-insights", getAdminCustomerInsights);
router.post("/admin/manual", createAdminOrder);
router.post("/admin/exchange", createExchangeOrder);
router.post("/admin/:id/courier/consignment", generateCourierConsignment);
router.post("/admin/:id/courier/sync", syncCourierTracking);
router.get("/admin/:id/courier/label", getCourierLabel);

module.exports = router;

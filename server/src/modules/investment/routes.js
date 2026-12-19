const express = require("express");
const router = express.Router();
const auth = require("../../middlewares/auth");
const { upload, handleMulterError } = require("../../middlewares/upload");
const { investmentAccessMiddleware } = require("./investmentAccess");
const service = require("./investmentCore.service");

// All investment routes require login and Super Admin / Investment permission
router.use(auth);
router.use(investmentAccessMiddleware);

// Investors CRUD
router.post("/upload-photo", upload.single("image"), handleMulterError, service.uploadInvestorPhoto);
router.get("/investors", service.getInvestors);
router.post("/investors", service.createInvestor);
router.put("/investors/:id", service.updateInvestor);
router.delete("/investors/:id", service.deleteInvestor);
router.get("/investors/:id/history", service.getInvestorHistory);

// Transactions & Profit distribution
router.get("/transactions", service.getAllTransactions);
router.post("/transactions", service.addTransaction);
router.delete("/transactions/:id", service.deleteTransaction);
router.post("/distribute-profit", service.distributeProfit);

module.exports = router;

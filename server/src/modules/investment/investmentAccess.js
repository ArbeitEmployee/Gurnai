const mongoose = require("mongoose");
const Investor = require("../../models/Investor");
const { InvestmentTransaction } = require("../../models/InvestmentTransaction");

// Check if user is strictly Super Admin
const isSuperAdminUser = (user) => {
  if (!user) return false;
  const role = String(user.userType || user.role || "").toLowerCase().trim();
  if (role !== "admin") return false;
  return user.adminSettings?.isSuperAdmin !== false;
};

// Check if user is super admin or has manageInvestment permission
const checkInvestmentAccess = (user) => {
  if (!user) return false;
  const role = String(user.userType || user.role || "").toLowerCase().trim();
  if (role !== "admin") return false;

  // In single-store setup, an admin is superadmin unless isSuperAdmin is explicitly false
  if (user.adminSettings?.isSuperAdmin !== false) {
    return true;
  }

  // If specific role permission manageInvestment is granted
  const permissions = user.adminSettings?.permissions;
  if (permissions && typeof permissions === "object" && permissions.manageInvestment === true) {
    return true;
  }

  return false;
};

const investmentAccessMiddleware = (req, res, next) => {
  if (!checkInvestmentAccess(req.user)) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Only Super Admin or authorized roles can access Investment module.",
    });
  }
  next();
};

module.exports = {
  isSuperAdminUser,
  checkInvestmentAccess,
  investmentAccessMiddleware,
};

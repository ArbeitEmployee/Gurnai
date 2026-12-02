const mongoose = require("mongoose");

const INVESTMENT_TRANSACTION_TYPES = [
  "capital_invest", // Initial or additional investment (+)
  "profit_added",   // Profit allocation (+)
  "loss_deducted",  // Loss allocation (-)
  "withdraw",       // Withdrawal by investor (-)
  "capital_refund", // Returning capital (-)
];

const investmentTransactionSchema = new mongoose.Schema(
  {
    investor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Investor",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: INVESTMENT_TRANSACTION_TYPES,
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    // Reference period if profit_added (e.g. "January 2026", "2026-H1", etc.)
    periodType: {
      type: String,
      enum: ["monthly", "half_yearly", "yearly", "custom", "none"],
      default: "none",
    },
    periodLabel: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },
    paymentMethod: {
      type: String,
      trim: true,
      default: "Cash",
      maxlength: 100,
    },
    note: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

investmentTransactionSchema.index({ investor: 1, date: -1 });
investmentTransactionSchema.index({ type: 1, date: -1 });

const InvestmentTransaction = mongoose.model(
  "InvestmentTransaction",
  investmentTransactionSchema
);

module.exports = {
  InvestmentTransaction,
  INVESTMENT_TRANSACTION_TYPES,
};

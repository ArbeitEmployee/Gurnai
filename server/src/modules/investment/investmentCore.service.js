const mongoose = require("mongoose");
const Investor = require("../../models/Investor");
const { InvestmentTransaction } = require("../../models/InvestmentTransaction");
const { isSuperAdminUser } = require("./investmentAccess");
const { uploadImageBuffer } = require("../../config/cloudinary");

const cleanString = (val) => (val === undefined || val === null ? undefined : String(val).trim());

const INVESTOR_PROFILE_FIELDS = [
  "nameBn",
  "nameEn",
  "designation",
  "fatherName",
  "motherName",
  "dateOfBirth",
  "joiningDate",
  "nid",
  "permanentAddress",
  "presentAddress",
  "religion",
  "occupation",
  "phone",
  "email",
  "notes",
  "photoUrl",
];

const NOMINEE_FIELDS = [
  "nameBn",
  "nameEn",
  "fatherName",
  "motherName",
  "dateOfBirth",
  "relation",
  "nid",
  "permanentAddress",
  "presentAddress",
  "religion",
  "occupation",
  "phone",
  "sharePercentage",
  "photoUrl",
];

const buildNomineePayload = (nomineeInput = {}, existingNominee = {}) => {
  const result = { ...(existingNominee || {}) };
  if (!nomineeInput || typeof nomineeInput !== "object") return result;
  for (const field of NOMINEE_FIELDS) {
    if (nomineeInput[field] !== undefined) {
      result[field] = String(nomineeInput[field] || "").trim();
    }
  }
  return result;
};

const generateNextInvestorId = async () => {
  const existing = await Investor.find({
    investorId: { $regex: "^[0-9]{6,}$" },
  })
    .select("investorId")
    .lean();

  let maxNum = 100000;
  for (const row of existing) {
    const parsed = parseInt(row.investorId, 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }

  for (let offset = 1; offset <= 25; offset += 1) {
    const candidate = String(maxNum + offset);
    const taken = await Investor.exists({ investorId: candidate });
    if (!taken) {
      return candidate;
    }
  }

  return String(Date.now()).slice(-8);
};

const ensureInvestorIdsExist = async (investors = []) => {
  const missing = investors.filter((inv) => !inv.investorId);
  if (!missing.length) return investors;

  for (const inv of missing) {
    const nextId = await generateNextInvestorId();
    await Investor.updateOne(
      { _id: inv._id, $or: [{ investorId: { $exists: false } }, { investorId: "" }, { investorId: null }] },
      { $set: { investorId: nextId } }
    );
    inv.investorId = nextId;
  }

  return investors;
};

const roundMoney = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

const parseBoundaryDate = (value, isEnd = false) => {
  if (!value) return null;
  const str = String(value).trim();
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(str);
  const d = isDateOnly
    ? new Date(`${str}T${isEnd ? "23:59:59.999" : "00:00:00.000"}`)
    : new Date(str);
  if (Number.isNaN(d.getTime())) return null;
  if (!isDateOnly && isEnd) {
    d.setHours(23, 59, 59, 999);
  }
  return d;
};

const buildDateRangeQuery = (from, to) => {
  const start = parseBoundaryDate(from, false);
  const end = parseBoundaryDate(to, true);
  if (!start && !end) return null;
  const range = {};
  if (start) range.$gte = start;
  if (end) range.$lte = end;
  return range;
};

// 1. Get Investors List with their summaries
const getInvestors = async (req, res) => {
  try {
    const { search, status, from, to } = req.query;
    const query = {};

    if (status && ["active", "inactive"].includes(status)) {
      query.status = status;
    }

    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { investorId: { $regex: term, $options: "i" } },
        { name: { $regex: term, $options: "i" } },
        { nameBn: { $regex: term, $options: "i" } },
        { nameEn: { $regex: term, $options: "i" } },
        { phone: { $regex: term, $options: "i" } },
        { email: { $regex: term, $options: "i" } },
        { nid: { $regex: term, $options: "i" } },
      ];
    }

    const investors = await Investor.find(query).sort({ createdAt: -1 }).lean();
    await ensureInvestorIdsExist(investors);

    // Aggregate transactions per investor (with optional date range)
    const investorIds = investors.map((i) => i._id);
    const txMatch = { investor: { $in: investorIds } };
    const dateRange = buildDateRangeQuery(from, to);
    if (dateRange) {
      txMatch.date = dateRange;
    }

    const agg = await InvestmentTransaction.aggregate([
      { $match: txMatch },
      {
        $group: {
          _id: "$investor",
          totalInvested: {
            $sum: {
              $cond: [{ $eq: ["$type", "capital_invest"] }, "$amount", 0],
            },
          },
          totalProfitEarned: {
            $sum: {
              $cond: [
                { $eq: ["$type", "profit_added"] },
                "$amount",
                {
                  $cond: [
                    { $eq: ["$type", "loss_deducted"] },
                    { $multiply: ["$amount", -1] },
                    0,
                  ],
                },
              ],
            },
          },
          totalLossDeducted: {
            $sum: {
              $cond: [{ $eq: ["$type", "loss_deducted"] }, "$amount", 0],
            },
          },
          totalWithdrawn: {
            $sum: {
              $cond: [
                { $in: ["$type", ["withdraw", "capital_refund"]] },
                "$amount",
                0,
              ],
            },
          },
          transactionCount: { $sum: 1 },
        },
      },
    ]);

    const statsMap = new Map();
    agg.forEach((item) => {
      statsMap.set(String(item._id), item);
    });

    let overallCapital = 0;
    let overallProfit = 0;
    let overallWithdrawn = 0;

    const data = investors.map((inv) => {
      const stats = statsMap.get(String(inv._id)) || {
        totalInvested: 0,
        totalProfitEarned: 0,
        totalLossDeducted: 0,
        totalWithdrawn: 0,
        transactionCount: 0,
      };

      const totalInvested = roundMoney(stats.totalInvested);
      const totalProfitEarned = roundMoney(stats.totalProfitEarned);
      const totalLossDeducted = roundMoney(stats.totalLossDeducted);
      const totalWithdrawn = roundMoney(stats.totalWithdrawn);
      const currentBalance = roundMoney(
        totalInvested + totalProfitEarned - totalWithdrawn
      );

      overallCapital += totalInvested;
      overallProfit += totalProfitEarned;
      overallWithdrawn += totalWithdrawn;

      return {
        ...inv,
        totalInvested,
        totalProfitEarned,
        totalLossDeducted,
        totalWithdrawn,
        currentBalance,
        transactionCount: stats.transactionCount,
      };
    });

    const overallBalance = roundMoney(
      overallCapital + overallProfit - overallWithdrawn
    );

    return res.json({
      success: true,
      canEditInvestorDetails: isSuperAdminUser(req.user),
      investors: data,
      overview: {
        totalCapitalInvested: roundMoney(overallCapital),
        totalProfitDistributed: roundMoney(overallProfit),
        totalWithdrawn: roundMoney(overallWithdrawn),
        netOutstandingBalance: overallBalance,
        investorCount: data.length,
      },
    });
  } catch (err) {
    console.error("getInvestors error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 2. Create Investor
const createInvestor = async (req, res) => {
  try {
    const {
      name,
      nameBn,
      nameEn,
      initialInvest,
      paymentMethod,
      date,
      nominee,
    } = req.body;

    const resolvedName =
      cleanString(name) || cleanString(nameEn) || cleanString(nameBn) || "";
    if (!resolvedName) {
      return res.status(400).json({ success: false, message: "Investor name is required" });
    }

    const investorId = await generateNextInvestorId();
    const payload = {
      investorId,
      name: resolvedName,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    };

    for (const field of INVESTOR_PROFILE_FIELDS) {
      if (req.body[field] !== undefined) {
        payload[field] = String(req.body[field] || "").trim();
      }
    }
    if (!payload.nameEn && resolvedName) {
      payload.nameEn = resolvedName;
    }
    if (nominee && typeof nominee === "object") {
      payload.nominee = buildNomineePayload(nominee);
    }

    const investor = await Investor.create(payload);

    // If an initial investment was provided
    const initialAmount = Number(initialInvest || 0);
    if (initialAmount > 0) {
      await InvestmentTransaction.create({
        investor: investor._id,
        type: "capital_invest",
        amount: initialAmount,
        paymentMethod: paymentMethod || "Cash",
        date: date ? new Date(date) : new Date(),
        note: "Initial capital investment",
        createdBy: req.user._id,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Investor created successfully",
      investor,
    });
  } catch (err) {
    console.error("createInvestor error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 3. Update Investor
const updateInvestor = async (req, res) => {
  try {
    if (!isSuperAdminUser(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only Super Admin can update investor details.",
      });
    }

    const { id } = req.params;
    const { name, status, nominee } = req.body;

    const investor = await Investor.findById(id);
    if (!investor) {
      return res.status(404).json({ success: false, message: "Investor not found" });
    }

    if (!investor.investorId) {
      investor.investorId = await generateNextInvestorId();
    }

    for (const field of INVESTOR_PROFILE_FIELDS) {
      if (req.body[field] !== undefined) {
        investor[field] = String(req.body[field] || "").trim();
      }
    }

    const resolvedName =
      cleanString(name) ||
      cleanString(req.body.nameEn) ||
      cleanString(req.body.nameBn);
    if (resolvedName) {
      investor.name = resolvedName;
    }

    if (status && ["active", "inactive"].includes(status)) {
      investor.status = status;
    }

    if (nominee && typeof nominee === "object") {
      investor.nominee = buildNomineePayload(
        nominee,
        investor.nominee?.toObject ? investor.nominee.toObject() : investor.nominee
      );
    }

    investor.updatedBy = req.user._id;
    await investor.save();

    return res.json({
      success: true,
      message: "Investor updated successfully",
      investor,
    });
  } catch (err) {
    console.error("updateInvestor error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 4. Delete Investor (and transactions)
const deleteInvestor = async (req, res) => {
  try {
    const { id } = req.params;
    const investor = await Investor.findById(id);
    if (!investor) {
      return res.status(404).json({ success: false, message: "Investor not found" });
    }

    await InvestmentTransaction.deleteMany({ investor: id });
    await Investor.findByIdAndDelete(id);

    return res.json({
      success: true,
      message: "Investor and associated transaction history deleted successfully",
    });
  } catch (err) {
    console.error("deleteInvestor error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 5. Get Investor Details and Full Transaction History
const getInvestorHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, from, to } = req.query;

    const investor = await Investor.findById(id).lean();
    if (!investor) {
      return res.status(404).json({ success: false, message: "Investor not found" });
    }
    await ensureInvestorIdsExist([investor]);

    const query = { investor: id };
    if (type) {
      query.type = type;
    }

    const dateRange = buildDateRangeQuery(from, to);
    if (dateRange) {
      query.date = dateRange;
    }

    const transactions = await InvestmentTransaction.find(query)
      .sort({ date: -1, createdAt: -1 })
      .populate("createdBy", "name email")
      .lean();

    // Lifetime summary for this investor (unfiltered by date for accurate balance)
    const allInvestorTx = await InvestmentTransaction.find({ investor: id }).lean();
    let totalInvested = 0;
    let totalProfitEarned = 0;
    let totalWithdrawn = 0;

    allInvestorTx.forEach((tx) => {
      const amt = roundMoney(tx.amount);
      if (tx.type === "capital_invest") totalInvested += amt;
      else if (tx.type === "profit_added") totalProfitEarned += amt;
      else if (tx.type === "loss_deducted") totalProfitEarned -= amt;
      else if (["withdraw", "capital_refund"].includes(tx.type)) totalWithdrawn += amt;
    });

    const currentBalance = roundMoney(totalInvested + totalProfitEarned - totalWithdrawn);

    return res.json({
      success: true,
      canEditInvestorDetails: isSuperAdminUser(req.user),
      investor: {
        ...investor,
        totalInvested: roundMoney(totalInvested),
        totalProfitEarned: roundMoney(totalProfitEarned),
        totalWithdrawn: roundMoney(totalWithdrawn),
        currentBalance,
      },
      transactions,
    });
  } catch (err) {
    console.error("getInvestorHistory error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 6. Add Single Transaction (Invest, Withdraw, or Profit)
const addTransaction = async (req, res) => {
  try {
    const {
      investorId,
      type,
      amount,
      date,
      paymentMethod,
      periodType,
      periodLabel,
      note,
    } = req.body;

    if (!investorId) {
      return res.status(400).json({ success: false, message: "Investor is required" });
    }
    if (!type) {
      return res.status(400).json({ success: false, message: "Transaction type is required" });
    }
    const parsedAmount = Number(amount || 0);
    if (parsedAmount <= 0) {
      return res.status(400).json({ success: false, message: "Amount must be greater than zero" });
    }

    const investor = await Investor.findById(investorId);
    if (!investor) {
      return res.status(404).json({ success: false, message: "Investor not found" });
    }

    const tx = await InvestmentTransaction.create({
      investor: investorId,
      type,
      amount: parsedAmount,
      date: date ? new Date(date) : new Date(),
      paymentMethod: paymentMethod || "Cash",
      periodType: periodType || "none",
      periodLabel: periodLabel || "",
      note: note || "",
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Transaction recorded successfully",
      transaction: tx,
    });
  } catch (err) {
    console.error("addTransaction error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 7. Distribute Profit or Loss to multiple investors (Monthly / 6-Month / Yearly)
const distributeProfit = async (req, res) => {
  try {
    const {
      totalBusinessProfit,
      distributionType, // "profit" | "loss"
      periodType, // monthly, half_yearly, yearly, custom
      periodLabel, // e.g. "January 2026", "2026 Full Year"
      date,
      allocations, // Array of { investorId, profitAmount, note }
    } = req.body;

    if (!Array.isArray(allocations) || allocations.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Allocations list cannot be empty",
      });
    }

    const isLossMode =
      String(distributionType || "").trim().toLowerCase() === "loss" ||
      Number(totalBusinessProfit || 0) < 0;

    const validAllocations = allocations.filter(
      (a) => a.investorId && Number(a.profitAmount || 0) !== 0
    );

    if (validAllocations.length === 0) {
      return res.status(400).json({
        success: false,
        message: `Please enter ${isLossMode ? "loss" : "profit"} amount for at least one investor`,
      });
    }

    const txDocs = validAllocations.map((a) => {
      const rawAmount = Number(a.profitAmount || 0);
      const entryIsLoss = isLossMode || rawAmount < 0;
      const absAmount = roundMoney(Math.abs(rawAmount));
      const labelWord = entryIsLoss ? "Loss" : "Profit";

      return {
        investor: a.investorId,
        type: entryIsLoss ? "loss_deducted" : "profit_added",
        amount: absAmount,
        date: date ? new Date(date) : new Date(),
        periodType: periodType || "monthly",
        periodLabel: periodLabel || "",
        paymentMethod: entryIsLoss ? "Loss Share" : "Profit Share",
        note:
          a.note ||
          `${labelWord} share for period: ${periodLabel || periodType || "N/A"}${
            totalBusinessProfit !== undefined && totalBusinessProfit !== ""
              ? ` (Total Business ${labelWord}: ${totalBusinessProfit})`
              : ""
          }`,
        createdBy: req.user._id,
      };
    });

    const inserted = await InvestmentTransaction.insertMany(txDocs);
    const hasLoss = txDocs.some((tx) => tx.type === "loss_deducted");

    return res.status(201).json({
      success: true,
      message: `${hasLoss ? "Loss" : "Profit"} allocated successfully to ${inserted.length} investor(s)`,
      allocatedCount: inserted.length,
      transactions: inserted,
    });
  } catch (err) {
    console.error("distributeProfit error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 8. Get All Transactions across all investors (for ledger / export)
const getAllTransactions = async (req, res) => {
  try {
    const { type, investorId, from, to } = req.query;
    const query = {};
    if (type) query.type = type;
    if (investorId) query.investor = investorId;

    const dateRange = buildDateRangeQuery(from, to);
    if (dateRange) {
      query.date = dateRange;
    }

    const transactions = await InvestmentTransaction.find(query)
      .sort({ date: -1, createdAt: -1 })
      .populate("investor", "name phone email status")
      .populate("createdBy", "name email")
      .lean();

    return res.json({
      success: true,
      transactions,
    });
  } catch (err) {
    console.error("getAllTransactions error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// 9. Delete Transaction
const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const tx = await InvestmentTransaction.findByIdAndDelete(id);
    if (!tx) {
      return res.status(404).json({ success: false, message: "Transaction not found" });
    }
    return res.json({ success: true, message: "Transaction deleted successfully" });
  } catch (err) {
    console.error("deleteTransaction error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const uploadInvestorPhoto = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: "Please select an image file to upload",
      });
    }

    const uploaded = await uploadImageBuffer(req.file.buffer, {
      folder: "investors",
    });

    const url = uploaded?.secure_url || uploaded?.url || "";
    if (!url) {
      return res.status(500).json({
        success: false,
        message: "Failed to upload image",
      });
    }

    return res.json({
      success: true,
      url,
    });
  } catch (err) {
    console.error("uploadInvestorPhoto error:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Image upload failed",
    });
  }
};

module.exports = {
  uploadInvestorPhoto,
  getInvestors,
  createInvestor,
  updateInvestor,
  deleteInvestor,
  getInvestorHistory,
  getAllTransactions,
  addTransaction,
  distributeProfit,
  deleteTransaction,
};

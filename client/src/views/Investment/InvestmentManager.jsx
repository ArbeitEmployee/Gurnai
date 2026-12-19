"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import {
  FiUsers,
  FiDollarSign,
  FiTrendingUp,
  FiPlus,
  FiSearch,
  FiArrowUpRight,
  FiArrowDownLeft,
  FiCalendar,
  FiTrash2,
  FiEye,
  FiPieChart,
  FiRefreshCw,
  FiClock,
  FiCreditCard,
  FiFileText,
  FiX,
  FiCheckCircle,
  FiDownload,
  FiChevronDown,
  FiUser,
  FiPhone,
  FiMail,
  FiArrowLeft,
} from "react-icons/fi";
import {
  exportOverallInvestment,
  exportInvestorsTable,
  exportInvestorStatement,
} from "../../utils/investmentExport";
import InvestorDetailsModal, {
  PERSONAL_FIELDS,
  NOMINEE_FIELDS,
  buildInvestorFormState,
  PhotoUploadField,
} from "../../components/Dashboard/InvestorDetailsModal";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const getAuthHeaders = () => {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return `৳${num.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getTodayIso = () => new Date().toISOString().split("T")[0];

const resolveDateParams = (mode, from, to) => {
  if (mode === "single" && from) {
    return { from, to: from };
  }
  if (mode === "range") {
    const params = {};
    if (from) params.from = from;
    if (to) params.to = to;
    return params;
  }
  return {};
};

function DateFilterControl({ mode, from, to, onChange }) {
  const today = getTodayIso();

  const handleModeChange = (nextMode) => {
    if (nextMode === "all") {
      onChange({ mode: "all", from: "", to: "" });
    } else if (nextMode === "single") {
      const target = from || today;
      onChange({ mode: "single", from: target, to: target });
    } else {
      const end = to || today;
      const start = from || today;
      onChange({ mode: "range", from: start, to: end });
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
      <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-full sm:w-auto">
        {[
          { id: "all", label: "All Time" },
          { id: "single", label: "Single Day" },
          { id: "range", label: "Date Range" },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleModeChange(opt.id)}
            className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-semibold text-center transition cursor-pointer ${
              mode === opt.id
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {mode === "single" && (
        <div className="flex items-center gap-1.5 w-full sm:w-auto max-w-full">
          <div className="flex-1 min-w-0 sm:flex-none sm:w-[150px]">
            <input
              type="date"
              value={from}
              onChange={(e) => {
                const val = e.target.value;
                onChange({ mode: "single", from: val, to: val });
              }}
              className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={() => onChange({ mode: "single", from: today, to: today })}
            className="shrink-0 px-2.5 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400 rounded-xl transition cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onChange({ mode: "all", from: "", to: "" })}
            className="shrink-0 p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
            title="Clear Date Filter"
          >
            <FiX size={14} />
          </button>
        </div>
      )}

      {mode === "range" && (
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] sm:flex sm:items-center gap-1.5 w-full sm:w-auto items-center">
          <div className="min-w-0 sm:w-[140px]">
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => onChange({ mode: "range", from: e.target.value, to })}
              className="w-full px-2 sm:px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <span className="text-xs text-slate-400 shrink-0 px-0.5">to</span>
          <div className="min-w-0 sm:w-[140px]">
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => onChange({ mode: "range", from, to: e.target.value })}
              className="w-full px-2 sm:px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={() => onChange({ mode: "all", from: "", to: "" })}
            className="shrink-0 p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
            title="Clear Date Filter"
          >
            <FiX size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function ExportMenu({
  label = "Export",
  onSelect,
  loading = false,
  compact = false,
  align = "right",
  dropUp = false,
  variant = "outline",
  fullWidthMobile = false,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const widthClass = fullWidthMobile ? "w-full justify-center sm:w-auto" : "";

  const btnClass = compact
    ? "p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
    : variant === "primary"
    ? `flex items-center gap-1.5 px-3 py-2 sm:px-3.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl text-xs sm:text-sm font-medium transition border border-slate-200 dark:border-slate-700 ${widthClass}`
    : `flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition ${widthClass}`;

  return (
    <div
      className={`relative ${fullWidthMobile ? "block sm:inline-block" : "inline-block"} text-left ${className}`}
      ref={menuRef}
    >
      <button
        type="button"
        disabled={loading}
        onClick={() => setOpen((prev) => !prev)}
        className={`${btnClass} ${loading ? "opacity-60 cursor-wait" : "cursor-pointer"}`}
        title={label}
      >
        <FiDownload size={compact ? 15 : 14} className={loading ? "animate-pulse" : ""} />
        {!compact && <span>{loading ? "Exporting..." : label}</span>}
        {!compact && <FiChevronDown size={13} />}
      </button>

      {open && (
        <div
          className={`absolute ${
            align === "left" ? "left-0" : "right-0"
          } ${
            dropUp ? "bottom-full mb-1.5" : "mt-1.5"
          } w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1 z-40`}
        >
          {[
            { id: "csv", text: "Export CSV (.csv)" },
            { id: "excel", text: "Export Excel (.xlsx)" },
            { id: "pdf", text: "Export PDF (.pdf)" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setOpen(false);
                onSelect(opt.id);
              }}
              className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 hover:text-indigo-700 dark:hover:text-indigo-300 transition cursor-pointer"
            >
              {opt.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const PAYMENT_METHOD_OPTIONS = [
  { value: "Cash", label: "Cash" },
  { value: "Bank", label: "Bank Transfer" },
  { value: "bKash", label: "bKash" },
  { value: "Nagad", label: "Nagad" },
  { value: "Cheque", label: "Cheque" },
];

function PaymentMethodSelect({ value, onChange, openUp = true }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const selected =
    PAYMENT_METHOD_OPTIONS.find((opt) => opt.value === value) ||
    PAYMENT_METHOD_OPTIONS[0];

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-3 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-sm text-left text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
      >
        <span>{selected.label}</span>
        <FiChevronDown
          size={14}
          className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`absolute left-0 right-0 z-50 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 overflow-hidden ${
            openUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          {PAYMENT_METHOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 text-xs font-medium transition cursor-pointer ${
                opt.value === value
                  ? "bg-indigo-600 text-white"
                  : "text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/30"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function InvestmentManager() {
  const [investors, setInvestors] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState({ mode: "all", from: "", to: "" });

  // Modals
  const [showAddInvestorModal, setShowAddInvestorModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showDistributeProfitModal, setShowDistributeProfitModal] = useState(false);
  const [detailsModalInvestor, setDetailsModalInvestor] = useState(null);
  const [canEditInvestorDetails, setCanEditInvestorDetails] = useState(false);

  // Selected investor for history view
  const [selectedInvestorId, setSelectedInvestorId] = useState(null);
  const [investorHistory, setInvestorHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyFilterType, setHistoryFilterType] = useState("");
  const [historyDateFilter, setHistoryDateFilter] = useState({ mode: "all", from: "", to: "" });
  const [exportingKey, setExportingKey] = useState("");

  // Form states
  const createInitialInvestorForm = () => ({
    ...buildInvestorFormState(),
    initialInvest: "",
    paymentMethod: "Cash",
    date: new Date().toISOString().split("T")[0],
  });

  const [investorForm, setInvestorForm] = useState(createInitialInvestorForm);

  const [transactionForm, setTransactionForm] = useState({
    investorId: "",
    type: "withdraw", // or capital_invest, profit_added
    amount: "",
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "Cash",
    note: "",
  });

  const [profitDistForm, setProfitDistForm] = useState({
    distributionType: "profit", // "profit" | "loss"
    totalBusinessProfit: "",
    periodType: "monthly",
    periodLabel: "",
    date: new Date().toISOString().split("T")[0],
    allocations: {}, // { [investorId]: amount }
    notes: {}, // { [investorId]: note }
  });

  // Fetch investors & overview
  const fetchInvestors = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        ...resolveDateParams(dateFilter.mode, dateFilter.from, dateFilter.to),
      };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const res = await axios.get(`${baseUrl}/investment/investors`, {
        headers: getAuthHeaders(),
        params,
      });

      if (res.data?.success) {
        setInvestors(res.data.investors || []);
        setOverview(res.data.overview || null);
        setCanEditInvestorDetails(Boolean(res.data.canEditInvestorDetails));
      }
    } catch (err) {
      console.error("fetchInvestors error:", err);
      toast.error(err.response?.data?.message || "Failed to load investors");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, dateFilter]);

  useEffect(() => {
    fetchInvestors();
  }, [fetchInvestors]);

  // Fetch single investor history
  const fetchInvestorHistory = useCallback(async (id, filterType = "", hDate = { mode: "all", from: "", to: "" }) => {
    if (!id) return;
    try {
      setHistoryLoading(true);
      const params = {
        ...resolveDateParams(hDate.mode, hDate.from, hDate.to),
      };
      if (filterType) params.type = filterType;

      const res = await axios.get(`${baseUrl}/investment/investors/${id}/history`, {
        headers: getAuthHeaders(),
        params,
      });

      if (res.data?.success) {
        setInvestorHistory(res.data);
        if (res.data.canEditInvestorDetails !== undefined) {
          setCanEditInvestorDetails(Boolean(res.data.canEditInvestorDetails));
        }
      }
    } catch (err) {
      console.error("fetchInvestorHistory error:", err);
      toast.error(err.response?.data?.message || "Failed to load investor history");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedInvestorId) {
      fetchInvestorHistory(selectedInvestorId, historyFilterType, historyDateFilter);
    } else {
      setInvestorHistory(null);
    }
  }, [selectedInvestorId, historyFilterType, historyDateFilter, fetchInvestorHistory]);

  // Handle Add Investor
  const handleCreateInvestor = async (e) => {
    e.preventDefault();
    const resolvedName =
      investorForm.nameEn?.trim() ||
      investorForm.nameBn?.trim() ||
      investorForm.name?.trim() ||
      "";
    if (!resolvedName) {
      toast.error("Please enter investor name (English or Bangla)");
      return;
    }
    try {
      const res = await axios.post(
        `${baseUrl}/investment/investors`,
        {
          ...investorForm,
          name: resolvedName,
        },
        {
          headers: getAuthHeaders(),
        }
      );
      if (res.data?.success) {
        toast.success(
          res.data?.investor?.investorId
            ? `Investor created (ID: ${res.data.investor.investorId})`
            : res.data.message || "Investor created successfully"
        );
        setShowAddInvestorModal(false);
        setInvestorForm(createInitialInvestorForm());
        fetchInvestors();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Error creating investor");
    }
  };

  // Handle Add Single Transaction
  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!transactionForm.investorId) {
      toast.error("Please select an investor");
      return;
    }
    if (!transactionForm.amount || Number(transactionForm.amount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    try {
      const res = await axios.post(
        `${baseUrl}/investment/transactions`,
        transactionForm,
        { headers: getAuthHeaders() }
      );
      if (res.data?.success) {
        toast.success(res.data.message || "Transaction recorded successfully");
        setShowTransactionModal(false);
        setTransactionForm({
          investorId: "",
          type: "withdraw",
          amount: "",
          date: new Date().toISOString().split("T")[0],
          paymentMethod: "Cash",
          note: "",
        });
        fetchInvestors();
        if (selectedInvestorId === transactionForm.investorId) {
          fetchInvestorHistory(selectedInvestorId, historyFilterType);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Error saving transaction");
    }
  };

  // Handle Distribute Profit / Loss to multiple investors
  const handleDistributeProfit = async (e) => {
    e.preventDefault();
    const isLoss =
      profitDistForm.distributionType === "loss" ||
      Number(profitDistForm.totalBusinessProfit || 0) < 0;

    const allocationsArray = Object.entries(profitDistForm.allocations)
      .map(([invId, amount]) => ({
        investorId: invId,
        profitAmount: Number(amount || 0),
        note: profitDistForm.notes[invId] || "",
      }))
      .filter((a) => a.profitAmount !== 0);

    if (allocationsArray.length === 0) {
      toast.error(
        `Please allocate ${isLoss ? "loss" : "profit"} amount to at least one investor`
      );
      return;
    }

    try {
      const payload = {
        distributionType: isLoss ? "loss" : "profit",
        totalBusinessProfit: profitDistForm.totalBusinessProfit,
        periodType: profitDistForm.periodType,
        periodLabel: profitDistForm.periodLabel,
        date: profitDistForm.date,
        allocations: allocationsArray,
      };

      const res = await axios.post(
        `${baseUrl}/investment/distribute-profit`,
        payload,
        { headers: getAuthHeaders() }
      );

      if (res.data?.success) {
        toast.success(
          res.data.message ||
            `${isLoss ? "Loss" : "Profit"} distributed successfully`
        );
        setShowDistributeProfitModal(false);
        setProfitDistForm({
          distributionType: "profit",
          totalBusinessProfit: "",
          periodType: "monthly",
          periodLabel: "",
          date: new Date().toISOString().split("T")[0],
          allocations: {},
          notes: {},
        });
        fetchInvestors();
        if (selectedInvestorId) {
          fetchInvestorHistory(selectedInvestorId, historyFilterType);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to distribute profit/loss");
    }
  };

  // Delete transaction
  const handleDeleteTransaction = async (txId) => {
    if (!window.confirm("Are you sure you want to delete this transaction record?")) {
      return;
    }
    try {
      const res = await axios.delete(`${baseUrl}/investment/transactions/${txId}`, {
        headers: getAuthHeaders(),
      });
      if (res.data?.success) {
        toast.success("Transaction deleted");
        fetchInvestors();
        if (selectedInvestorId) {
          fetchInvestorHistory(selectedInvestorId, historyFilterType);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Error deleting transaction");
    }
  };

  // Delete Investor
  const handleDeleteInvestor = async (id, name) => {
    if (
      !window.confirm(
        `Are you sure you want to delete investor "${name}" and all their history?`
      )
    ) {
      return;
    }
    try {
      const res = await axios.delete(`${baseUrl}/investment/investors/${id}`, {
        headers: getAuthHeaders(),
      });
      if (res.data?.success) {
        toast.success(res.data.message || "Investor deleted");
        if (selectedInvestorId === id) setSelectedInvestorId(null);
        fetchInvestors();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Error deleting investor");
    }
  };

  // Export Handlers
  const handleExportOverall = async (format) => {
    try {
      setExportingKey("overall");
      const dateParams = resolveDateParams(dateFilter.mode, dateFilter.from, dateFilter.to);
      let allTransactions = [];
      try {
        const res = await axios.get(`${baseUrl}/investment/transactions`, {
          headers: getAuthHeaders(),
          params: dateParams,
        });
        if (res.data?.success) {
          allTransactions = res.data.transactions || [];
        }
      } catch (txErr) {
        console.warn("Could not fetch all transactions for overall export:", txErr);
      }

      exportOverallInvestment({
        format,
        overview: overview || {},
        investors,
        transactions: allTransactions,
        filters: { search, status: statusFilter, ...dateParams },
      });
      toast.success(`Overall report exported (${format.toUpperCase()})`);
    } catch (err) {
      console.error("handleExportOverall error:", err);
      toast.error("Failed to export overall report");
    } finally {
      setExportingKey("");
    }
  };

  const handleExportInvestorsList = (format) => {
    try {
      if (!investors.length) {
        toast.error("No investors to export");
        return;
      }
      const dateParams = resolveDateParams(dateFilter.mode, dateFilter.from, dateFilter.to);
      exportInvestorsTable({
        format,
        investors,
        filters: { search, status: statusFilter, ...dateParams },
      });
      toast.success(`Investors list exported (${format.toUpperCase()})`);
    } catch (err) {
      console.error("handleExportInvestorsList error:", err);
      toast.error("Failed to export investors list");
    }
  };

  const handleExportInvestorStatement = async (format, investorId, preloaded = null) => {
    try {
      const key = `investor-${investorId}`;
      setExportingKey(key);
      let investorData = preloaded?.investor;
      let txData = preloaded?.transactions;
      const appliedFilter = preloaded ? historyFilterType : "";
      const activeDate = preloaded
        ? resolveDateParams(historyDateFilter.mode, historyDateFilter.from, historyDateFilter.to)
        : resolveDateParams(dateFilter.mode, dateFilter.from, dateFilter.to);

      if (!investorData) {
        const res = await axios.get(`${baseUrl}/investment/investors/${investorId}/history`, {
          headers: getAuthHeaders(),
          params: activeDate,
        });
        if (!res.data?.success) {
          toast.error("Failed to load investor details for export");
          return;
        }
        investorData = res.data.investor;
        txData = res.data.transactions || [];
      }

      exportInvestorStatement({
        format,
        investor: investorData,
        transactions: txData || [],
        filterType: appliedFilter,
        from: activeDate.from || "",
        to: activeDate.to || "",
      });
      toast.success(`${investorData.name}'s statement exported (${format.toUpperCase()})`);
    } catch (err) {
      console.error("handleExportInvestorStatement error:", err);
      toast.error("Failed to export investor statement");
    } finally {
      setExportingKey("");
    }
  };

  return (
    <div className="w-full space-y-4 sm:space-y-6 p-3 sm:p-4 md:p-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FiTrendingUp className="text-indigo-600 dark:text-indigo-400" />
            Investment Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track capital investments, record periodic profit distribution, and manage investor withdrawals.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setShowAddInvestorModal(true)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs sm:text-sm font-medium transition shadow-sm w-full sm:w-auto cursor-pointer"
          >
            <FiPlus size={15} />
            Add Investor
          </button>
          <button
            type="button"
            onClick={() => setShowDistributeProfitModal(true)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-medium transition shadow-sm w-full sm:w-auto cursor-pointer"
          >
            <FiPieChart size={15} />
            Distribute Profit
          </button>
          <button
            type="button"
            onClick={() => setShowTransactionModal(true)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:px-4 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs sm:text-sm font-medium transition shadow-sm w-full sm:w-auto cursor-pointer"
          >
            <FiCreditCard size={15} />
            Add Transaction
          </button>
          <ExportMenu
            label="Export Overall"
            variant="primary"
            fullWidthMobile
            loading={exportingKey === "overall"}
            onSelect={handleExportOverall}
          />
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Capital */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Capital Invested
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <FiDollarSign size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(overview?.totalCapitalInvested)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across {overview?.investorCount || 0} investor(s)
          </div>
        </div>

        {/* Card 2: Total Profit Shared */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Profit Distributed
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FiTrendingUp size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatCurrency(overview?.totalProfitDistributed)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Monthly / Yearly allocated profit
          </div>
        </div>

        {/* Card 3: Total Withdrawn */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Withdrawn
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <FiArrowDownLeft size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-rose-600 dark:text-rose-400">
            {formatCurrency(overview?.totalWithdrawn)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Total money paid out to investors
          </div>
        </div>

        {/* Card 4: Net Balance (Payable) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Outstanding Balance
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <FiFileText size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {formatCurrency(overview?.netOutstandingBalance)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Remaining capital + profit to date
          </div>
        </div>
      </div>

      {/* Main Content: Investors List or Selected Investor History */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {selectedInvestorId ? (
          /* Investor History View */
          <div className="p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <button
                type="button"
                onClick={() => setSelectedInvestorId(null)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-indigo-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <FiArrowLeft size={14} />
                <span>Back to Investors List</span>
              </button>

              <ExportMenu
                label="Export"
                loading={exportingKey === `investor-${selectedInvestorId}`}
                onSelect={(format) =>
                  handleExportInvestorStatement(format, selectedInvestorId, investorHistory)
                }
              />
            </div>

            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 mb-6">
              {/* Left: Investor Identity */}
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                {investorHistory?.investor?.photoUrl ? (
                  <img
                    src={investorHistory.investor.photoUrl}
                    alt={investorHistory?.investor?.name || "Investor"}
                    className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/20 border border-indigo-200/70 dark:border-indigo-700/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-lg">
                    {(investorHistory?.investor?.name || "I").charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {investorHistory?.investor?.investorId && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md font-mono text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800">
                        ID: {investorHistory.investor.investorId}
                      </span>
                    )}
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                      {investorHistory?.investor?.name}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full font-semibold capitalize ${
                        investorHistory?.investor?.status === "active"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800"
                          : "bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          investorHistory?.investor?.status === "active"
                            ? "bg-emerald-500"
                            : "bg-slate-400"
                        }`}
                      />
                      {investorHistory?.investor?.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <FiPhone size={12} className="text-slate-400" />
                      {investorHistory?.investor?.phone || "No phone"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FiMail size={12} className="text-slate-400" />
                      {investorHistory?.investor?.email || "No email"}
                    </span>
                    {investorHistory?.investor?.designation && (
                      <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                        • {investorHistory.investor.designation}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Action Toolbar */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2.5 w-full xl:w-auto xl:justify-end">
                <button
                  type="button"
                  onClick={() => setDetailsModalInvestor(investorHistory?.investor)}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-2xs transition cursor-pointer whitespace-nowrap"
                >
                  <FiUser size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Investor Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTransactionForm((prev) => ({
                      ...prev,
                      investorId: selectedInvestorId,
                      type: "withdraw",
                    }));
                    setShowTransactionModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-sm transition-all duration-150 cursor-pointer whitespace-nowrap"
                >
                  <FiArrowDownLeft size={14} className="stroke-[2.5] shrink-0" />
                  <span className="sm:hidden">Withdraw</span>
                  <span className="hidden sm:inline">Record Withdrawal</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTransactionForm((prev) => ({
                      ...prev,
                      investorId: selectedInvestorId,
                      type: "capital_invest",
                    }));
                    setShowTransactionModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow-sm transition-all duration-150 cursor-pointer whitespace-nowrap"
                >
                  <FiPlus size={14} className="stroke-[2.5] shrink-0" />
                  <span>Add Capital</span>
                </button>
              </div>
            </div>

            {/* Investor Stat Badges */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl px-4 my-4">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-500">
                  Total Capital Invested
                </span>
                <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatCurrency(investorHistory?.investor?.totalInvested)}
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-500">
                  Total Profit Received
                </span>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatCurrency(investorHistory?.investor?.totalProfitEarned)}
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-500">
                  Total Withdrawn
                </span>
                <p className="text-lg font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                  {formatCurrency(investorHistory?.investor?.totalWithdrawn)}
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-slate-500">
                  Current Balance
                </span>
                <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {formatCurrency(investorHistory?.investor?.currentBalance)}
                </p>
              </div>
            </div>

            {/* Filter transactions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Transaction History
              </h3>
              <div className="flex flex-wrap items-center gap-2.5">
                <DateFilterControl
                  mode={historyDateFilter.mode}
                  from={historyDateFilter.from}
                  to={historyDateFilter.to}
                  onChange={setHistoryDateFilter}
                />
                <select
                  value={historyFilterType}
                  onChange={(e) => setHistoryFilterType(e.target.value)}
                  className="text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">All Transactions</option>
                  <option value="capital_invest">Capital Invest (+)</option>
                  <option value="profit_added">Profit Added (+)</option>
                  <option value="loss_deducted">Loss Deducted (-)</option>
                  <option value="withdraw">Withdrawal (-)</option>
                  <option value="capital_refund">Capital Refund (-)</option>
                </select>
              </div>
            </div>

            {/* Transactions Table */}
            {historyLoading ? (
              <div className="py-12 text-center text-slate-400">Loading history...</div>
            ) : investorHistory?.transactions?.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                No transaction records found for this investor.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-4 whitespace-nowrap">Date</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Type</th>
                      <th className="py-3.5 px-4 min-w-[260px] sm:min-w-[300px] whitespace-nowrap">Period / Details</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Payment Method</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">Amount</th>
                      <th className="py-3.5 px-4 text-center whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {investorHistory?.transactions?.map((tx) => {
                      const isPositive =
                        tx.type === "capital_invest" || tx.type === "profit_added";
                      return (
                        <tr
                          key={tx._id}
                          className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {formatDate(tx.date)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                tx.type === "profit_added"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                                  : tx.type === "capital_invest"
                                  ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                                  : "bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400"
                              }`}
                            >
                              {isPositive ? (
                                <FiArrowUpRight size={14} />
                              ) : (
                                <FiArrowDownLeft size={14} />
                              )}
                              {tx.type === "capital_invest"
                                ? "Capital Invest"
                                : tx.type === "profit_added"
                                ? "Profit Share"
                                : tx.type === "loss_deducted"
                                ? "Loss Share"
                                : tx.type === "capital_refund"
                                ? "Capital Refund"
                                : "Withdrawal"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 min-w-[260px] sm:min-w-[300px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            {tx.periodLabel && (
                              <span className="font-semibold text-slate-800 dark:text-white mr-1.5">
                                [{tx.periodLabel}]
                              </span>
                            )}
                            <span className="text-xs text-slate-500">
                              {tx.note || "-"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-500 text-xs whitespace-nowrap">
                            {tx.paymentMethod || "Cash"}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-bold whitespace-nowrap ${
                              isPositive
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {isPositive ? "+" : "-"}
                            {formatCurrency(tx.amount)}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteTransaction(tx._id)}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                              title="Delete Transaction"
                            >
                              <FiTrash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* Investors List View */
          <div>
            {/* Filter toolbar */}
            <div className="p-3.5 sm:p-4 md:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
                <div className="relative flex-1 sm:max-w-md">
                  <FiSearch
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    type="text"
                    placeholder="Search ID, name, phone, email or NID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="flex-1 sm:flex-none px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>

                  <button
                    type="button"
                    onClick={fetchInvestors}
                    className="shrink-0 p-2 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                    title="Refresh"
                  >
                    <FiRefreshCw size={16} />
                  </button>

                  <ExportMenu
                    label="Export Table"
                    className="shrink-0"
                    onSelect={handleExportInvestorsList}
                  />
                </div>
              </div>

              <div className="flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                  <FiCalendar size={14} />
                  <span>Date Filter:</span>
                </div>
                <DateFilterControl
                  mode={dateFilter.mode}
                  from={dateFilter.from}
                  to={dateFilter.to}
                  onChange={setDateFilter}
                />
              </div>
            </div>

            {/* Table */}
            {loading ? (
              <div className="py-16 text-center text-slate-400">
                Loading investor records...
              </div>
            ) : investors.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                No investors found. Click &quot;Add Investor&quot; to create your first investor.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm sm:text-[15px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-50/70 dark:bg-slate-800/40">
                      <th className="py-4 px-5">Investor</th>
                      <th className="py-4 px-5 text-right whitespace-nowrap">Capital Invested</th>
                      <th className="py-4 px-5 text-right whitespace-nowrap">Profit Earned</th>
                      <th className="py-4 px-5 text-right whitespace-nowrap">Total Withdrawn</th>
                      <th className="py-4 px-5 text-right whitespace-nowrap">Current Balance</th>
                      <th className="py-4 px-5 text-center">Status</th>
                      <th className="py-4 px-5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {investors.map((inv, idx) => (
                      <tr
                        key={inv._id}
                        className="hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition cursor-pointer"
                        onClick={() => setSelectedInvestorId(inv._id)}
                      >
                        <td className="py-5 px-5 min-w-[270px]">
                          <div className="flex items-center gap-3.5">
                            {inv.photoUrl ? (
                              <img
                                src={inv.photoUrl}
                                alt={inv.name}
                                className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/20 border border-indigo-200/70 dark:border-indigo-700/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-base shrink-0">
                                {(inv.name || "I").charAt(0).toUpperCase()}
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {inv.investorId && (
                                  <span className="px-2.5 py-0.5 text-xs font-mono font-bold rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800">
                                    #{inv.investorId}
                                  </span>
                                )}
                                <span className="text-base font-bold text-slate-900 dark:text-white">
                                  {inv.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDetailsModalInvestor(inv);
                                  }}
                                  className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/70 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-indigo-900/30 transition cursor-pointer"
                                >
                                  Details
                                </button>
                              </div>
                              <div className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1">
                                {inv.phone || inv.email || "No contact info"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-5 px-5 text-right font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatCurrency(inv.totalInvested)}
                        </td>
                        <td className="py-5 px-5 text-right font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatCurrency(inv.totalProfitEarned)}
                        </td>
                        <td className="py-5 px-5 text-right font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          {formatCurrency(inv.totalWithdrawn)}
                        </td>
                        <td className="py-5 px-5 text-right text-base font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                          {formatCurrency(inv.currentBalance)}
                        </td>
                        <td className="py-5 px-5 text-center">
                          <span
                            className={`inline-block px-3 py-1 text-xs font-semibold rounded-full capitalize ${
                              inv.status === "active"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800"
                                : "bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td
                          className="py-5 px-5 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedInvestorId(inv._id)}
                              className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition cursor-pointer"
                              title="View History / Statement"
                            >
                              <FiEye size={18} />
                            </button>
                            <ExportMenu
                              label="Export Investor Statement"
                              compact
                              dropUp={investors.length > 2 && idx >= investors.length - 2}
                              loading={exportingKey === `investor-${inv._id}`}
                              onSelect={(format) =>
                                handleExportInvestorStatement(format, inv._id)
                              }
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setTransactionForm((prev) => ({
                                  ...prev,
                                  investorId: inv._id,
                                  type: "withdraw",
                                }));
                                setShowTransactionModal(true);
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400 rounded-lg transition cursor-pointer"
                            >
                              Withdraw
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteInvestor(inv._id, inv.name)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition cursor-pointer"
                              title="Delete"
                            >
                              <FiTrash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL 1: Add Investor */}
      {showAddInvestorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Add New Investor
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Save করলে অটোমেটিক একটি ইউনিক Investor ID তৈরি হবে।
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddInvestorModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateInvestor} className="overflow-y-auto p-6 space-y-6">
              {/* Personal & Family Info */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
                  ব্যক্তিগত ও পারিবারিক তথ্য (Personal &amp; Family Info)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <PhotoUploadField
                    label="ইনভেস্টরের ছবি (Investor Photo)"
                    value={investorForm.photoUrl || ""}
                    onChange={(url) =>
                      setInvestorForm({
                        ...investorForm,
                        photoUrl: url,
                      })
                    }
                  />
                  {PERSONAL_FIELDS.map((field) => (
                    <div
                      key={field.key}
                      className={field.fullWidth ? "sm:col-span-2" : ""}
                    >
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {field.label}
                      </label>
                      <input
                        type="text"
                        placeholder={field.placeholder}
                        value={investorForm[field.key] || ""}
                        onChange={(e) =>
                          setInvestorForm({
                            ...investorForm,
                            [field.key]: e.target.value,
                          })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Nominee Info */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">
                  নমিনির তথ্য (Nominee Info)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <PhotoUploadField
                    label="নমিনির ছবি (Nominee Photo)"
                    value={investorForm.nominee?.photoUrl || ""}
                    onChange={(url) =>
                      setInvestorForm({
                        ...investorForm,
                        nominee: {
                          ...(investorForm.nominee || {}),
                          photoUrl: url,
                        },
                      })
                    }
                  />
                  {NOMINEE_FIELDS.map((field) => (
                    <div
                      key={field.key}
                      className={field.fullWidth ? "sm:col-span-2" : ""}
                    >
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {field.label}
                      </label>
                      <input
                        type="text"
                        placeholder={field.placeholder}
                        value={investorForm.nominee?.[field.key] || ""}
                        onChange={(e) =>
                          setInvestorForm({
                            ...investorForm,
                            nominee: {
                              ...(investorForm.nominee || {}),
                              [field.key]: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Initial Capital Investment */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-3 border border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Initial Capital Investment (Optional)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Amount (৳)
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={investorForm.initialInvest}
                      onChange={(e) =>
                        setInvestorForm({
                          ...investorForm,
                          initialInvest: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Payment Method
                    </label>
                    <PaymentMethodSelect
                      value={investorForm.paymentMethod}
                      openUp
                      onChange={(val) =>
                        setInvestorForm({
                          ...investorForm,
                          paymentMethod: val,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={investorForm.date}
                      onChange={(e) =>
                        setInvestorForm({
                          ...investorForm,
                          date: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddInvestorModal(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium cursor-pointer"
                >
                  Save Investor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Add Transaction (Withdrawal or Invest) */}
      {showTransactionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Record Transaction
              </h3>
              <button
                type="button"
                onClick={() => setShowTransactionModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Select Investor *
                </label>
                <select
                  required
                  value={transactionForm.investorId}
                  onChange={(e) =>
                    setTransactionForm({
                      ...transactionForm,
                      investorId: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm"
                >
                  <option value="">-- Choose Investor --</option>
                  {investors.map((i) => (
                    <option key={i._id} value={i._id}>
                      {i.investorId ? `[${i.investorId}] ` : ""}{i.name} (Balance: {formatCurrency(i.currentBalance)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Transaction Type *
                  </label>
                  <select
                    value={transactionForm.type}
                    onChange={(e) =>
                      setTransactionForm({
                        ...transactionForm,
                        type: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm font-medium"
                  >
                    <option value="withdraw">Withdrawal (-)</option>
                    <option value="capital_invest">Add Capital (+)</option>
                    <option value="capital_refund">Capital Refund (-)</option>
                    <option value="loss_deducted">Loss Deducted (-)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Amount (৳) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 10000"
                    value={transactionForm.amount}
                    onChange={(e) =>
                      setTransactionForm({
                        ...transactionForm,
                        amount: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={transactionForm.date}
                    onChange={(e) =>
                      setTransactionForm({
                        ...transactionForm,
                        date: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={transactionForm.paymentMethod}
                    onChange={(e) =>
                      setTransactionForm({
                        ...transactionForm,
                        paymentMethod: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank Transfer</option>
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Note / Reference
                </label>
                <textarea
                  rows={2}
                  placeholder="Reason, transaction ID, or note..."
                  value={transactionForm.note}
                  onChange={(e) =>
                    setTransactionForm({
                      ...transactionForm,
                      note: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowTransactionModal(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-sm font-medium"
                >
                  Confirm Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Periodic Profit Distribution (Monthly, 6-Month, Yearly) */}
      {showDistributeProfitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl p-6 shadow-xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FiPieChart
                    className={
                      profitDistForm.distributionType === "loss"
                        ? "text-rose-600"
                        : "text-emerald-600"
                    }
                  />
                  {profitDistForm.distributionType === "loss"
                    ? "Distribute Loss to Investors"
                    : "Distribute Profit to Investors"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Input business profit or loss for a period and distribute each investor&apos;s share.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDistributeProfitModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleDistributeProfit} className="mt-4 space-y-4">
              {/* Profit / Loss Mode Toggle */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    setProfitDistForm((prev) => ({
                      ...prev,
                      distributionType: "profit",
                    }))
                  }
                  className={`py-2 rounded-lg text-xs font-bold transition ${
                    profitDistForm.distributionType !== "loss"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                  }`}
                >
                  Profit (+)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setProfitDistForm((prev) => ({
                      ...prev,
                      distributionType: "loss",
                    }))
                  }
                  className={`py-2 rounded-lg text-xs font-bold transition ${
                    profitDistForm.distributionType === "loss"
                      ? "bg-rose-600 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                  }`}
                >
                  Loss (-)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Period Frequency *
                  </label>
                  <select
                    value={profitDistForm.periodType}
                    onChange={(e) => {
                      const type = e.target.value;
                      setProfitDistForm({
                        ...profitDistForm,
                        periodType: type,
                        periodLabel:
                          type === "monthly"
                            ? "Monthly Profit"
                            : type === "half_yearly"
                            ? "6 Months Profit"
                            : "Yearly Profit",
                      });
                    }}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm"
                  >
                    <option value="monthly">Monthly (মাসিক)</option>
                    <option value="half_yearly">6 Months (৬ মাস)</option>
                    <option value="yearly">1 Year (১ বছর)</option>
                    <option value="custom">Custom Range</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Period Name / Label
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. October 2026 / 2026 H1"
                    value={profitDistForm.periodLabel}
                    onChange={(e) =>
                      setProfitDistForm({
                        ...profitDistForm,
                        periodLabel: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {profitDistForm.distributionType === "loss"
                      ? "Total Business Loss (৳)"
                      : "Total Business Profit (৳)"}
                  </label>
                  <input
                    type="number"
                    placeholder={
                      profitDistForm.distributionType === "loss"
                        ? "e.g. 1000 or -1000"
                        : "e.g. 100000"
                    }
                    value={profitDistForm.totalBusinessProfit}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProfitDistForm((prev) => ({
                        ...prev,
                        totalBusinessProfit: val,
                        ...(Number(val) < 0 ? { distributionType: "loss" } : {}),
                      }));
                    }}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-sm"
                  />
                </div>
              </div>

              {/* Investor list with profit/loss allocation inputs */}
              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {profitDistForm.distributionType === "loss"
                    ? "Investor Loss Allocation (-):"
                    : "Investor Profit Allocation (+):"}
                </label>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
                  {investors.map((inv) => (
                    <div
                      key={inv._id}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900"
                    >
                      <div>
                        <div className="font-semibold text-sm text-slate-900 dark:text-white">
                          {inv.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          Capital: {formatCurrency(inv.totalInvested)} | Current Balance:{" "}
                          {formatCurrency(inv.currentBalance)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                            ৳
                          </span>
                          <input
                            type="number"
                            step="any"
                            placeholder={
                              profitDistForm.distributionType === "loss"
                                ? "Loss amount"
                                : "Profit amount"
                            }
                            value={profitDistForm.allocations[inv._id] || ""}
                            onChange={(e) =>
                              setProfitDistForm({
                                ...profitDistForm,
                                allocations: {
                                  ...profitDistForm.allocations,
                                  [inv._id]: e.target.value,
                                },
                              })
                            }
                            className="w-36 pl-6 pr-3 py-1.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-lg text-sm text-right font-medium"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Allocated Preview */}
              <div
                className={`flex items-center justify-between p-3 rounded-xl border ${
                  profitDistForm.distributionType === "loss"
                    ? "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800"
                    : "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800"
                }`}
              >
                <span
                  className={`text-xs font-bold ${
                    profitDistForm.distributionType === "loss"
                      ? "text-rose-800 dark:text-rose-300"
                      : "text-emerald-800 dark:text-emerald-300"
                  }`}
                >
                  {profitDistForm.distributionType === "loss"
                    ? "Total Loss Allocated to Investors:"
                    : "Total Allocated to Investors:"}
                </span>
                <span
                  className={`text-sm font-bold ${
                    profitDistForm.distributionType === "loss"
                      ? "text-rose-700 dark:text-rose-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  {profitDistForm.distributionType === "loss" ? "-" : ""}
                  {formatCurrency(
                    Object.values(profitDistForm.allocations).reduce(
                      (sum, val) => sum + Math.abs(Number(val || 0)),
                      0
                    )
                  )}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowDistributeProfitModal(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2 text-white rounded-xl text-sm font-medium ${
                    profitDistForm.distributionType === "loss"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {profitDistForm.distributionType === "loss"
                    ? "Deduct Loss & Save"
                    : "Distribute & Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL 4: Investor Details & Nominee Info */}
      <InvestorDetailsModal
        open={Boolean(detailsModalInvestor)}
        investor={detailsModalInvestor}
        canEdit={canEditInvestorDetails}
        onClose={() => setDetailsModalInvestor(null)}
        onUpdated={(updatedInvestor) => {
          setDetailsModalInvestor(updatedInvestor);
          fetchInvestors();
          if (selectedInvestorId && updatedInvestor?._id === selectedInvestorId) {
            fetchInvestorHistory(selectedInvestorId, historyFilterType, historyDateFilter);
          }
        }}
      />
    </div>
  );
}

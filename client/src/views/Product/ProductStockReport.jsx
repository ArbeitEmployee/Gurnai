import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { FiChevronDown, FiDownload, FiPrinter, FiRefreshCw, FiSearch } from "react-icons/fi";
import BarcodePrintModal from "../../components/Dashboard/BarcodePrintModal";
import { exportStockReport } from "../../utils/stockReportExport";

const baseUrl = process.env.NEXT_PUBLIC_API_URL;

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Product stock report — reuses the /api/reports/module stock endpoint.
const ProductStockReport = () => {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [barcodeModal, setBarcodeModal] = useState({
    open: false,
    mode: "single",
    product: null,
  });

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await axios.get(`${baseUrl}/reports/module`, {
        headers: getAuthHeaders(),
        params: { type: "stock" },
      });
      setRows(data?.rows || []);
      setSummary(data?.summary || null);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load stock report");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(
      (row) =>
        String(row.title || "").toLowerCase().includes(term) ||
        String(row.sku || "").toLowerCase().includes(term),
    );
  }, [rows, search]);

  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef(null);

  useEffect(() => {
    if (!showExportMenu) return undefined;
    const handleOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showExportMenu]);

  const handleExport = (format) => {
    setShowExportMenu(false);
    if (!filtered.length) {
      toast.error("No products to export");
      return;
    }
    try {
      exportStockReport({
        format,
        rows: filtered,
        summary: summary || {},
        search,
      });
      toast.success(`Stock report exported (${format.toUpperCase()})`);
    } catch (error) {
      console.error("handleExport error:", error);
      toast.error("Failed to export stock report");
    }
  };

  const statusBadge = (row) => {
    const stock = Number(row.stock || 0);
    const threshold = Number(row.lowStockThreshold || 0);
    if (stock <= 0) return "border-red-200 bg-red-50 text-red-700";
    if (threshold > 0 && stock <= threshold) return "border-amber-200 bg-amber-50 text-amber-700";
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  };

  const statusLabel = (row) => {
    const stock = Number(row.stock || 0);
    const threshold = Number(row.lowStockThreshold || 0);
    if (stock <= 0) return "Out of stock";
    if (threshold > 0 && stock <= threshold) return "Low stock";
    return "Healthy";
  };

  return (
    <div className="app-panel space-y-4 sm:space-y-5 p-3.5 sm:p-5 md:p-6">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-black md:text-2xl">Product Stock Report</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">Current stock levels with low-stock alerts.</p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() =>
              setBarcodeModal({
                open: true,
                mode: "bulk",
                product: null,
              })
            }
            disabled={!filtered.some((r) => Number(r.stock || 0) > 0)}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50 cursor-pointer w-full sm:w-auto"
          >
            <FiPrinter size={14} /> Bulk Print Barcodes
          </button>
          <div className="relative w-full sm:w-auto" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setShowExportMenu((prev) => !prev)}
              disabled={!filtered.length}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer w-full sm:w-auto"
            >
              <FiDownload size={14} />
              <span>Export</span>
              <FiChevronDown size={13} />
            </button>
            {showExportMenu && (
              <div className="absolute left-0 sm:left-auto sm:right-0 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white py-1 shadow-lg z-40">
                {[
                  { id: "csv", text: "Export CSV (.csv)" },
                  { id: "excel", text: "Export Excel (.xlsx)" },
                  { id: "pdf", text: "Export PDF (.pdf)" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleExport(opt.id)}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  >
                    {opt.text}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={fetchReport}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-600 transition hover:bg-slate-50 cursor-pointer w-full sm:w-auto"
          >
            <FiRefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: "Products", value: summary.count ?? rows.length, color: "text-black" },
            { label: "Total Stock", value: Number(summary.totalStock || 0), color: "text-black" },
            {
              label: "Low Stock",
              value: Number(summary.lowStock ?? summary.lowStockCount ?? 0),
              color: "text-amber-600",
            },
            {
              label: "Out of Stock",
              value: Number(summary.outOfStock ?? summary.outOfStockCount ?? 0),
              color: "text-red-600",
            },
          ].map((card) => (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs uppercase tracking-wider text-slate-500">{card.label}</p>
              <p className={`mt-1 text-lg font-bold ${card.color}`}>{card.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="relative max-w-md">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
        <input
          type="text"
          placeholder="Search product or SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm"
        />
      </div>

      {/* Mobile Card List */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
            Loading report...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
            No products found.
          </div>
        ) : (
          filtered.map((row, index) => (
            <div
              key={row.productId || index}
              className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-black line-clamp-2">{row.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">SKU: {row.sku || "—"}</p>
                </div>
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge(row)}`}>
                  {statusLabel(row)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-xs">
                <div>
                  <span className="text-[10px] uppercase text-slate-400">Stock</span>
                  <p className="font-bold text-slate-900">
                    {Number(row.stock || 0)}
                    {row.unit ? <span className="ml-1 font-normal text-slate-500">{row.unit}</span> : null}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400">Low Alert</span>
                  <p className="font-semibold text-slate-700">{Number(row.lowStockThreshold || 0)}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400">Price</span>
                  <p className="font-semibold text-slate-900">{Number(row.regularPrice || 0).toFixed(2)} Tk</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={Number(row.stock || 0) <= 0}
                  onClick={() =>
                    setBarcodeModal({
                      open: true,
                      mode: "single",
                      product: row,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-900 hover:text-white disabled:opacity-40 cursor-pointer"
                >
                  <FiPrinter size={13} />
                  <span>Print Barcode</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-100 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Low Alert At</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              <tr><td colSpan="7" className="px-4 py-10 text-center text-slate-400">Loading report...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="7" className="px-4 py-10 text-center text-slate-400">No products found.</td></tr>
            ) : (
              filtered.map((row, index) => (
                <tr key={index} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-black">{row.title}</td>
                  <td className="px-4 py-3 text-slate-600">{row.sku || "—"}</td>
                  <td className="px-4 py-3 font-semibold">
                    {Number(row.stock || 0)}
                    {row.unit ? <span className="ml-1 text-xs font-normal text-slate-500">{row.unit}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{Number(row.lowStockThreshold || 0)}</td>
                  <td className="px-4 py-3">{Number(row.regularPrice || 0).toFixed(2)} Tk</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2 py-0.5 text-xs ${statusBadge(row)}`}>
                      {statusLabel(row)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={Number(row.stock || 0) <= 0}
                      onClick={() =>
                        setBarcodeModal({
                          open: true,
                          mode: "single",
                          product: row,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-900 hover:text-white disabled:opacity-40 cursor-pointer"
                      title={
                        Number(row.stock || 0) <= 0
                          ? "Out of stock"
                          : "Print Barcode Labels"
                      }
                    >
                      <FiPrinter size={13} />
                      <span>Barcode</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <BarcodePrintModal
        open={barcodeModal.open}
        mode={barcodeModal.mode}
        product={barcodeModal.product}
        products={filtered}
        onClose={() => setBarcodeModal({ open: false, mode: "single", product: null })}
      />

    </div>
  );
};

export default ProductStockReport;

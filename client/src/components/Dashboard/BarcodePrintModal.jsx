"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { FiMinus, FiPlus, FiPrinter, FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";

const getBarcodeValue = (item) => {
  const sku = String(item?.sku || "").trim();
  if (sku) return sku;
  const idStr = String(item?.productId || item?._id || "").trim();
  return idStr ? idStr.slice(-10).toUpperCase() : "0000000000";
};

const getEffectivePrice = (item) => {
  const reg = Number(item?.regularPrice ?? item?.price ?? 0);
  const sale = item?.salePrice !== null && item?.salePrice !== undefined ? Number(item.salePrice) : null;
  if (sale !== null && Number.isFinite(sale) && sale > 0 && sale < reg) {
    return sale;
  }
  return Number.isFinite(reg) ? reg : 0;
};

const formatPriceText = (price) => {
  const num = Number(price || 0);
  return Number.isInteger(num) ? `${num} Tk` : `${num.toFixed(2)} Tk`;
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const generateBarcodeSvgMarkup = (codeValue) => {
  if (typeof document === "undefined") return "";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  try {
    JsBarcode(svg, codeValue, {
      format: "CODE128",
      width: 1.7,
      height: 42,
      displayValue: true,
      fontSize: 12,
      textMargin: 2,
      margin: 4,
      background: "#ffffff",
      lineColor: "#000000",
    });
    return svg.outerHTML;
  } catch {
    return "";
  }
};

function BarcodePreview({ item }) {
  const svgRef = useRef(null);
  const code = getBarcodeValue(item);
  const price = getEffectivePrice(item);

  useEffect(() => {
    if (!svgRef.current || !code) return;
    try {
      JsBarcode(svgRef.current, code, {
        format: "CODE128",
        width: 1.6,
        height: 44,
        displayValue: true,
        fontSize: 12,
        margin: 4,
        background: "#ffffff",
        lineColor: "#000000",
      });
    } catch (err) {
      console.error("Barcode render error:", err);
    }
  }, [code]);

  return (
    <div className="mx-auto w-full max-w-[240px] rounded-xl border border-black bg-white p-3 text-center shadow-2xs">
      <p className="line-clamp-2 text-xs font-bold text-black leading-tight mb-1.5">
        {item?.title || "Product"}
      </p>
      <div className="flex justify-center overflow-hidden">
        <svg ref={svgRef} className="max-w-full h-auto" />
      </div>
      <p className="mt-1 text-xs font-bold text-black">
        Price: {formatPriceText(price)}
      </p>
    </div>
  );
}

export default function BarcodePrintModal({
  open,
  onClose,
  mode = "single", // "single" | "bulk"
  product = null,
  products = [],
}) {
  const maxStock = Math.max(0, Math.floor(Number(product?.stock || 0)));
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (open && mode === "single") {
      setQuantity(maxStock > 0 ? 1 : 0);
    }
  }, [open, mode, product, maxStock]);

  const printableItems = useMemo(() => {
    if (mode === "single") {
      if (!product || maxStock <= 0) return [];
      const clamped = Math.min(Math.max(1, Math.floor(Number(quantity || 1))), maxStock);
      return [{ item: product, count: clamped }];
    }
    return (products || [])
      .map((p) => ({
        item: p,
        count: Math.max(0, Math.floor(Number(p?.stock || 0))),
      }))
      .filter((entry) => entry.count > 0);
  }, [mode, product, products, maxStock, quantity]);

  const totalLabels = useMemo(
    () => printableItems.reduce((sum, entry) => sum + entry.count, 0),
    [printableItems]
  );

  if (!open) return null;

  const handleQtyChange = (raw) => {
    if (raw === "") {
      setQuantity("");
      return;
    }
    const parsed = Math.floor(Number(raw));
    if (!Number.isFinite(parsed)) return;
    if (parsed < 1) {
      setQuantity(1);
      return;
    }
    if (parsed > maxStock) {
      setQuantity(maxStock);
      toast.error(`Maximum printable quantity is ${maxStock} (current stock)`);
      return;
    }
    setQuantity(parsed);
  };

  const handlePrint = () => {
    if (mode === "single") {
      const qtyNum = Math.floor(Number(quantity));
      if (!Number.isFinite(qtyNum) || qtyNum < 1 || qtyNum > maxStock) {
        toast.error(`Quantity must be between 1 and ${maxStock}`);
        return;
      }
    }

    if (totalLabels === 0) {
      toast.error("No stock available to print barcodes");
      return;
    }

    const svgCache = new Map();
    const labelsHtml = [];

    printableItems.forEach(({ item, count }) => {
      const code = getBarcodeValue(item);
      if (!svgCache.has(code)) {
        svgCache.set(code, generateBarcodeSvgMarkup(code));
      }
      const svgMarkup = svgCache.get(code);
      const titleHtml = escapeHtml(item?.title || "Product");
      const priceHtml = escapeHtml(formatPriceText(getEffectivePrice(item)));

      for (let i = 0; i < count; i += 1) {
        labelsHtml.push(`
          <div class="label-card">
            <div class="label-title">${titleHtml}</div>
            <div class="label-barcode">${svgMarkup}</div>
            <div class="label-price">Price: ${priceHtml}</div>
          </div>
        `);
      }
    });

    const pagesHtml = [];
    for (let i = 0; i < labelsHtml.length; i += 2) {
      const pageCards = labelsHtml.slice(i, i + 2).join("");
      pagesHtml.push(`<div class="label-page">${pageCards}</div>`);
    }

    const printWin = window.open("", "_blank", "width=960,height=720");
    if (!printWin) {
      toast.error("Popup blocked! Please allow popups to print barcodes.");
      return;
    }

    printWin.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Product Barcodes</title>
          <style>
            @page {
              margin: 0;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body {
              width: 100%;
              max-width: 100%;
              height: auto;
              margin: 0;
              padding: 0;
              font-family: Arial, Helvetica, sans-serif;
              background: #fff;
              color: #000 !important;
            }
            .grid {
              display: block;
              width: 100%;
            }
            .label-page {
              width: 100%;
              height: 73mm;
              max-height: 73mm;
              border-top: 3px solid transparent;
              padding: 3mm 0;
              overflow: hidden;
              display: flex;
              flex-direction: column;
              justify-content: space-evenly;
              align-items: center;
              page-break-inside: avoid;
              break-inside: avoid;
              page-break-after: always;
              break-after: page;
            }
            .label-page:last-child {
              page-break-after: auto;
              break-after: auto;
            }
            .label-card {
              width: 100%;
              max-width: 44mm;
              margin: 0 auto;
              border-bottom: 1px dashed #000;
              padding: 1.5mm 1mm;
              text-align: center;
              page-break-inside: avoid;
              break-inside: avoid;
              display: flex;
              flex-direction: column;
              justify-content: center;
              align-items: center;
            }
            .label-page .label-card:last-child {
              border-bottom: none;
            }
            .label-title {
              font-size: 11px;
              font-weight: 600;
              line-height: 1.4;
              max-height: 32px;
              padding-top: 1px;
              overflow: hidden;
              word-break: break-word;
              margin-bottom: 2px;
              color: #000;
            }
            .label-barcode {
              width: 100%;
              display: flex;
              justify-content: center;
              align-items: center;
            }
            .label-barcode svg {
              width: 100%;
              max-width: 42mm;
              height: auto;
              display: block;
              margin: 0 auto;
              shape-rendering: crispEdges;
            }
            .label-price {
              font-size: 11.5px;
              font-weight: 600;
              margin-top: 2px;
              color: #000;
            }
          </style>
        </head>
        <body>
          <div class="grid">${pagesHtml.join("")}</div>
          <script>
            window.onload = function () {
              setTimeout(function () {
                window.focus();
                window.print();
              }, 200);
            };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-xs">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {mode === "bulk" ? "Bulk Print Barcodes" : "Print Product Barcode"}
            </h3>
            <p className="text-xs text-slate-500">
              {mode === "bulk"
                ? "Prints labels serially based on each product's current stock"
                : "Set label quantity (between 1 and available stock)"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {mode === "single" && product ? (
            <>
              <BarcodePreview item={product} />

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span>Available Stock:</span>
                  <span className="font-bold text-slate-900">
                    {maxStock}
                    {product.unit ? ` ${product.unit}` : ""}
                  </span>
                </div>

                {maxStock <= 0 ? (
                  <p className="text-xs font-semibold text-rose-600">
                    Out of stock — cannot print barcode labels.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Print Quantity:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(Math.max(1, Number(quantity || 1) - 1))}
                        disabled={Number(quantity || 1) <= 1}
                        className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                      >
                        <FiMinus size={13} />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={maxStock}
                        value={quantity}
                        onChange={(e) => handleQtyChange(e.target.value)}
                        onBlur={() => {
                          if (!quantity || Number(quantity) < 1) setQuantity(1);
                        }}
                        className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-sm font-bold text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleQtyChange(Math.min(maxStock, Number(quantity || 1) + 1))}
                        disabled={Number(quantity || 1) >= maxStock}
                        className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                      >
                        <FiPlus size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuantity(maxStock)}
                        className="rounded-lg bg-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-300 cursor-pointer"
                      >
                        Max
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {printableItems.length > 0 && <BarcodePreview item={printableItems[0].item} />}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Products with Stock &gt; 0:</span>
                  <span className="font-bold text-slate-900">{printableItems.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Total Barcode Labels to Print:</span>
                  <span className="font-bold text-indigo-600">{totalLabels}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={totalLabels === 0}
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <FiPrinter size={14} />
            <span>Print ({totalLabels})</span>
          </button>
        </div>
      </div>
    </div>
  );
}

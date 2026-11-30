"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { FiPrinter, FiX } from "react-icons/fi";

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatInvoiceLabelDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatMoney = (value) => {
  const num = Number(value || 0);
  return Number.isInteger(num)
    ? num.toLocaleString("en-US")
    : num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
};

const formatPaymentLabel = (method) => {
  const raw = String(method || "cod").trim().toLowerCase();
  if (raw === "cod" || raw === "cash_on_delivery") return "Cash on Delivery";
  return raw.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatCompactUrl = (url) =>
  String(url || "")
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/\/+$/, "");

export default function OrderShippingLabelModal({
  isOpen,
  order,
  customer,
  brand,
  isCod,
  onClose,
  onPrintHtml,
}) {
  const [qrDataUrl, setQrDataUrl] = useState("");

  const labelData = useMemo(() => {
    if (!order) return null;

    const brandName = String(brand?.name || "Store").trim() || "Store";
    const brandPhone = String(brand?.phone || "").trim();
    const brandAddress = String(brand?.address || "").trim();
    const brandLogo = String(brand?.logo || "").trim();
    const siteUrl = String(brand?.siteUrl || "")
      .trim()
      .replace(/\/+$/, "");

    const orderNumber = String(order.orderNumber || order._id || "").trim();
    const issueDate = formatInvoiceLabelDate(order.createdAt);

    const shipping = order.shippingAddress || {};
    const custName = String(customer?.name || shipping.name || "Customer").trim();
    const custPhone = String(customer?.phone || shipping.phone || "").trim();
    const custEmail = String(customer?.email || "").trim();
    const city = String(shipping.city || "").trim();
    const district = String(shipping.district || "").trim();
    const street = String(shipping.address || "").trim();
    const postalCode =
      shipping.postalCode &&
      String(shipping.postalCode).trim().toUpperCase() !== "N/A"
        ? String(shipping.postalCode).trim()
        : "";

    const fullAddress = [street, city, district, postalCode]
      .filter(
        (part, index, arr) =>
          Boolean(part) &&
          arr.findIndex(
            (p) => String(p).toLowerCase() === String(part).toLowerCase(),
          ) === index,
      )
      .join(", ");

    const rawItems = Array.isArray(order.items) ? order.items : [];
    const totalQty = rawItems.reduce(
      (sum, item) => sum + Math.max(1, Number(item?.quantity || 1)),
      0,
    );
    const subtotal = Number(order.subtotal || 0);
    const shippingFee = Number(order.shippingFee || 0);
    const discount = Number(order.discount || 0);
    const total = Number(order.total || 0);

    const paymentMethodText = formatPaymentLabel(order.paymentMethod);
    const paymentStatus = String(order.paymentStatus || "").toLowerCase();
    const isPaid = paymentStatus === "completed" || paymentStatus === "paid";
    const paymentBadge = isCod && !isPaid ? "COD" : isPaid ? "PAID" : "DUE";

    const orderStatus = String(order.orderStatus || "pending")
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const courierInfo = order.courier?.consignmentId
      ? `${order.courier.providerName || "Courier"}: ${order.courier.consignmentId}`
      : "";

    const qrPayload = siteUrl
      ? `${siteUrl}/track-order/${encodeURIComponent(orderNumber)}`
      : `INV:${orderNumber}|PHONE:${custPhone}|TOTAL:${total}`;

    return {
      brandName,
      brandPhone,
      brandAddress,
      brandLogo,
      siteUrlCompact: formatCompactUrl(siteUrl),
      orderNumber,
      issueDate,
      custName,
      custPhone,
      custEmail,
      fullAddress,
      totalQty,
      subtotal,
      shippingFee,
      discount,
      total,
      paymentMethodText,
      paymentBadge,
      orderStatus,
      courierInfo,
      qrPayload,
    };
  }, [order, customer, brand, isCod]);

  useEffect(() => {
    let active = true;
    if (!isOpen || !labelData?.qrPayload) {
      setQrDataUrl("");
      return undefined;
    }

    QRCode.toDataURL(labelData.qrPayload, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error("QR generation failed:", err);
        if (active) setQrDataUrl("");
      });

    return () => {
      active = false;
    };
  }, [isOpen, labelData?.qrPayload]);

  if (!isOpen || !order || !labelData) return null;

  const handlePrint = () => {
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Invoice Label - ${escapeHtml(labelData.orderNumber)}</title>
          <style>
            @page { size: auto; margin: 6mm; }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body {
              margin: 0;
              padding: 0;
              font-family: Arial, Helvetica, sans-serif;
              color: #0f172a;
              background: #fff;
            }
            .label-card {
              width: 360px;
              max-width: 100%;
              margin: 0 auto;
              border: 1.5px solid #cbd5e1;
              border-radius: 8px;
              padding: 11px 13px;
              background: #fff;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              gap: 10px;
              padding-bottom: 8px;
              border-bottom: 2px solid #0f172a;
              margin-bottom: 8px;
            }
            .brand-logo {
              height: 46px;
              max-width: 190px;
              object-fit: contain;
              display: block;
            }
            .brand-name {
              font-size: 18px;
              font-weight: 800;
            }
            .inv-meta {
              text-align: right;
              line-height: 1.3;
            }
            .inv-tag {
              display: inline-block;
              background: #0f172a;
              color: #fff;
              font-size: 9px;
              font-weight: 800;
              letter-spacing: 0.8px;
              padding: 2px 6px;
              border-radius: 3px;
              margin-bottom: 2px;
            }
            .inv-no {
              font-size: 12px;
              font-weight: 800;
            }
            .inv-date {
              font-size: 10px;
              color: #475569;
            }
            .top-grid {
              display: flex;
              gap: 10px;
              align-items: center;
              margin-bottom: 8px;
            }
            .qr-wrap {
              width: 92px;
              flex-shrink: 0;
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 2px;
            }
            .qr-box {
              width: 92px;
              height: 92px;
              border: 1px solid #cbd5e1;
              border-radius: 5px;
              padding: 3px;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .qr-box img {
              width: 100%;
              height: 100%;
              display: block;
            }
            .qr-cap {
              font-size: 8px;
              font-weight: 700;
              letter-spacing: 0.6px;
              color: #64748b;
              text-transform: uppercase;
            }
            .meta-box {
              flex: 1;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 7px 9px;
              font-size: 10.5px;
              line-height: 1.5;
            }
            .meta-row {
              display: flex;
              justify-content: space-between;
              gap: 6px;
            }
            .meta-k {
              color: #64748b;
              font-weight: 600;
            }
            .meta-v {
              color: #0f172a;
              font-weight: 700;
              text-align: right;
            }
            .client-box {
              border: 1px solid #e2e8f0;
              border-left: 3px solid #0f172a;
              border-radius: 5px;
              padding: 6px 9px;
              margin-bottom: 8px;
              line-height: 1.35;
            }
            .sec-label {
              font-size: 9px;
              font-weight: 800;
              letter-spacing: 0.7px;
              text-transform: uppercase;
              color: #64748b;
              margin-bottom: 2px;
            }
            .client-name {
              font-size: 12.5px;
              font-weight: 700;
            }
            .client-addr {
              font-size: 10.5px;
              color: #334155;
            }
            .totals-box {
              background: #f8fafc;
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              padding: 6px 9px;
              margin-bottom: 7px;
              font-size: 10.5px;
            }
            .tot-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 2px;
              color: #334155;
            }
            .tot-final {
              border-top: 1.5px solid #0f172a;
              margin-top: 4px;
              padding-top: 5px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 13px;
              font-weight: 800;
              color: #0f172a;
            }
            .pay-pill {
              background: #0f172a;
              color: #fff;
              font-size: 9.5px;
              font-weight: 800;
              padding: 1px 6px;
              border-radius: 3px;
              margin-left: 5px;
            }
            .footer {
              border-top: 1px dashed #cbd5e1;
              padding-top: 6px;
              display: flex;
              justify-content: space-between;
              font-size: 9.5px;
              color: #64748b;
            }
            @media print {
              body { padding: 0; }
              .label-card { border: 1px solid #94a3b8; }
            }
          </style>
        </head>
        <body>
          <div class="label-card">
            <div class="header">
              <div>
                ${labelData.brandLogo ? `<img class="brand-logo" src="${escapeHtml(labelData.brandLogo)}" alt="${escapeHtml(labelData.brandName)}" />` : `<span class="brand-name">${escapeHtml(labelData.brandName)}</span>`}
              </div>
              <div class="inv-meta">
                <div class="inv-tag">INVOICE LABEL</div>
                <div class="inv-no">#${escapeHtml(labelData.orderNumber)}</div>
                ${labelData.issueDate ? `<div class="inv-date">${escapeHtml(labelData.issueDate)}</div>` : ""}
              </div>
            </div>

            <div class="top-grid">
              <div class="qr-wrap">
                <div class="qr-box">
                  ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR" />` : ""}
                </div>
                <span class="qr-cap">Scan to Track</span>
              </div>
              <div class="meta-box">
                <div class="meta-row">
                  <span class="meta-k">Payment:</span>
                  <span class="meta-v">${escapeHtml(labelData.paymentMethodText)}</span>
                </div>
                <div class="meta-row">
                  <span class="meta-k">Status:</span>
                  <span class="meta-v">${escapeHtml(labelData.orderStatus)}</span>
                </div>
                <div class="meta-row">
                  <span class="meta-k">Items:</span>
                  <span class="meta-v">${labelData.totalQty} pcs</span>
                </div>
                ${labelData.brandPhone ? `<div class="meta-row"><span class="meta-k">Support:</span><span class="meta-v">${escapeHtml(labelData.brandPhone)}</span></div>` : ""}
                ${labelData.courierInfo ? `<div class="meta-row"><span class="meta-k">Courier:</span><span class="meta-v">${escapeHtml(labelData.courierInfo)}</span></div>` : ""}
              </div>
            </div>

            <div class="client-box">
              <div class="sec-label">Bill / Ship To</div>
              <div class="client-name">${escapeHtml(labelData.custName)} · ${escapeHtml(labelData.custPhone)}</div>
              <div class="client-addr">${escapeHtml(labelData.fullAddress || "N/A")}</div>
            </div>

            <div class="totals-box">
              <div class="tot-row">
                <span>Subtotal</span>
                <span>৳${escapeHtml(formatMoney(labelData.subtotal))}</span>
              </div>
              <div class="tot-row">
                <span>Delivery</span>
                <span>${labelData.shippingFee > 0 ? `৳${escapeHtml(formatMoney(labelData.shippingFee))}` : "FREE"}</span>
              </div>
              ${labelData.discount > 0 ? `<div class="tot-row"><span>Discount</span><span>-৳${escapeHtml(formatMoney(labelData.discount))}</span></div>` : ""}
              <div class="tot-final">
                <span>Total <span class="pay-pill">${escapeHtml(labelData.paymentBadge)}</span></span>
                <span>৳${escapeHtml(formatMoney(labelData.total))}</span>
              </div>
            </div>

            <div class="footer">
              <span>${escapeHtml(labelData.siteUrlCompact || labelData.brandName)}</span>
              <span>Thank you for shopping!</span>
            </div>
          </div>
        </body>
      </html>
    `;

    onPrintHtml?.(`Invoice Label - ${labelData.orderNumber}`, html);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Invoice Label</h3>
            <p className="text-xs text-slate-500">
              Order #{labelData.orderNumber}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              <FiPrinter className="w-3.5 h-3.5" />
              Print Label
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors"
              aria-label="Close label modal"
            >
              <FiX className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Invoice Label Preview */}
        <div className="p-4 bg-slate-100 flex justify-center max-h-[82vh] overflow-y-auto">
          <div className="w-full max-w-[380px] bg-white border border-slate-300 rounded-lg p-3.5 shadow-sm text-slate-900">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-2.5 mb-2.5 border-b-2 border-slate-900">
              <div className="flex items-center min-w-0">
                {labelData.brandLogo ? (
                  <img
                    src={labelData.brandLogo}
                    alt={labelData.brandName}
                    style={{ height: 46, maxWidth: 190 }}
                    className="object-contain block"
                  />
                ) : (
                  <span className="text-lg font-extrabold tracking-tight truncate">
                    {labelData.brandName}
                  </span>
                )}
              </div>
              <div className="text-right leading-snug shrink-0">
                <span className="inline-block bg-slate-900 text-white text-[9px] font-extrabold tracking-wider uppercase px-1.5 py-0.5 rounded mb-0.5">
                  Invoice Label
                </span>
                <p className="text-xs font-extrabold text-slate-900">
                  #{labelData.orderNumber}
                </p>
                {labelData.issueDate ? (
                  <p className="text-[10px] text-slate-500">
                    {labelData.issueDate}
                  </p>
                ) : null}
              </div>
            </div>

            {/* QR + Invoice Metadata */}
            <div className="flex gap-3 items-center mb-2.5">
              <div
                style={{ width: 92 }}
                className="shrink-0 flex flex-col items-center gap-0.5"
              >
                <div
                  style={{ width: 92, height: 92 }}
                  className="border border-slate-300 rounded-md p-1 flex items-center justify-center bg-white"
                >
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR for ${labelData.orderNumber}`}
                      style={{ width: "100%", height: "100%" }}
                      className="object-contain block"
                    />
                  ) : (
                    <span className="text-[10px] text-slate-400">QR...</span>
                  )}
                </div>
                <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
                  Scan to Track
                </span>
              </div>

              <div className="flex-1 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 text-[10.5px] space-y-1 min-w-0">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Payment:</span>
                  <span className="font-bold text-slate-900 text-right truncate">
                    {labelData.paymentMethodText}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Status:</span>
                  <span className="font-bold text-slate-900 text-right">
                    {labelData.orderStatus}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Items:</span>
                  <span className="font-bold text-slate-900 text-right">
                    {labelData.totalQty} pcs
                  </span>
                </div>
                {labelData.brandPhone ? (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 font-semibold">
                      Support:
                    </span>
                    <span className="font-bold text-slate-900 text-right">
                      {labelData.brandPhone}
                    </span>
                  </div>
                ) : null}
                {labelData.courierInfo ? (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 font-semibold">
                      Courier:
                    </span>
                    <span className="font-bold text-slate-900 text-right truncate">
                      {labelData.courierInfo}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Client / Ship To */}
            <div className="border border-slate-200 border-l-[3px] border-l-slate-900 rounded-md px-2.5 py-2 mb-2.5 leading-snug">
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 mb-0.5">
                Bill / Ship To
              </p>
              <p className="text-xs font-bold text-slate-900">
                {labelData.custName} · {labelData.custPhone}
              </p>
              <p className="text-[10.5px] text-slate-600 mt-0.5">
                {labelData.fullAddress || "N/A"}
              </p>
            </div>

            {/* Invoice Totals */}
            <div className="bg-slate-50 border border-slate-300 rounded-md px-2.5 py-2 mb-2 text-[10.5px] space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">
                  ৳{formatMoney(labelData.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span
                  className={
                    labelData.shippingFee > 0
                      ? "font-semibold text-slate-900"
                      : "font-bold text-emerald-600"
                  }
                >
                  {labelData.shippingFee > 0
                    ? `৳${formatMoney(labelData.shippingFee)}`
                    : "FREE"}
                </span>
              </div>
              {labelData.discount > 0 ? (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span className="font-semibold">
                    -৳{formatMoney(labelData.discount)}
                  </span>
                </div>
              ) : null}
              <div className="border-t-[1.5px] border-slate-900 pt-1.5 mt-1 flex justify-between items-center text-xs font-extrabold text-slate-900">
                <span className="flex items-center gap-1.5">
                  Total
                  <span className="bg-slate-900 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                    {labelData.paymentBadge}
                  </span>
                </span>
                <span className="text-sm">৳{formatMoney(labelData.total)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-dashed border-slate-300 pt-1.5 flex items-center justify-between text-[9.5px] text-slate-500">
              <span>{labelData.siteUrlCompact || labelData.brandName}</span>
              <span>Thank you for shopping!</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

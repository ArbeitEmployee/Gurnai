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
      margin: 2,
      scale: 6,
      errorCorrectionLevel: "M",
      color: {
        dark: "#000000",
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
            @page { margin: 0; }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            html, body {
              width: 44mm;
              max-width: 44mm;
              height: auto;
              margin: 0 auto;
              padding: 1mm 0;
              font-family: Arial, Helvetica, sans-serif;
              font-weight: 400;
              color: #000 !important;
              background: #fff;
            }
            .label-card {
              width: 100%;
              margin: 0;
              padding: 0;
              background: #fff;
              break-inside: avoid;
              page-break-inside: avoid;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              gap: 4px;
              padding-bottom: 5px;
              border-bottom: 1.5px solid #000;
              margin-bottom: 5px;
            }
            .brand-logo {
              height: 34px;
              max-width: 100px;
              object-fit: contain;
              display: block;
              filter: grayscale(100%) contrast(200%);
            }
            .brand-name {
              font-size: 14px;
              font-weight: 600;
            }
            .inv-meta {
              text-align: right;
              line-height: 1.25;
            }
            .inv-tag {
              display: inline-block;
              background: #fff;
              color: #000;
              border: 1px solid #000;
              font-size: 7.5px;
              font-weight: 600;
              letter-spacing: 0.4px;
              padding: 1px 4px;
              border-radius: 2px;
              margin-bottom: 2px;
            }
            .inv-no {
              font-size: 10px;
              font-weight: 600;
            }
            .inv-date {
              font-size: 8px;
              color: #000;
            }
            .top-grid {
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 5px;
              margin-bottom: 5px;
            }
            .qr-wrap {
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 2px;
            }
            .qr-box {
              width: 30mm;
              height: 30mm;
              background: #fff;
              border: none;
              padding: 0;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .qr-box img {
              width: 100%;
              height: 100%;
              display: block;
              image-rendering: pixelated;
              image-rendering: crisp-edges;
            }
            .meta-box {
              width: 100%;
              background: #fff;
              border: 1px solid #000;
              border-radius: 2px;
              padding: 4px 5px;
              font-size: 9px;
              font-weight: 400;
              line-height: 1.4;
            }
            .meta-row {
              display: flex;
              justify-content: space-between;
              gap: 4px;
            }
            .meta-k {
              color: #000;
              font-weight: 400;
              flex-shrink: 0;
            }
            .meta-v {
              color: #000;
              font-weight: 400;
              text-align: right;
              word-break: break-word;
            }
            .client-box {
              width: 100%;
              border: 1px solid #000;
              border-left: 2px solid #000;
              border-radius: 2px;
              padding: 4px 5px;
              margin-bottom: 5px;
              line-height: 1.35;
              word-break: break-word;
            }
            .sec-label {
              font-size: 7.5px;
              font-weight: 400;
              letter-spacing: 0.4px;
              text-transform: uppercase;
              color: #000;
              margin-bottom: 2px;
            }
            .client-name {
              font-size: 9.5px;
              font-weight: 400;
            }
            .client-addr {
              font-size: 8.5px;
              font-weight: 400;
              color: #000;
            }
            .totals-box {
              width: 100%;
              background: #fff;
              border: 1px solid #000;
              border-radius: 2px;
              padding: 4px 5px;
              margin-bottom: 5px;
              font-size: 9px;
              font-weight: 400;
            }
            .tot-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 2px;
              color: #000;
            }
            .tot-final {
              border-top: 1px solid #000;
              margin-top: 3px;
              padding-top: 3px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 10.5px;
              font-weight: 400;
              color: #000;
            }
            .pay-pill {
              background: #fff;
              color: #000;
              border: 1px solid #000;
              font-size: 7.5px;
              font-weight: 400;
              padding: 0.5px 4px;
              border-radius: 2px;
              margin-left: 3px;
            }
            .footer {
              border-top: 1px dashed #000;
              padding-top: 4px;
              display: flex;
              flex-direction: column;
              align-items: center;
              text-align: center;
              gap: 2px;
              font-size: 8.5px;
              font-weight: 400;
              color: #000;
            }
            @media print {
              html, body {
                width: 44mm;
                height: auto;
                margin: 0 auto;
                padding: 1mm 0;
              }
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
          <div className="w-full max-w-[380px] bg-white border border-black rounded-lg p-3.5 shadow-sm text-black">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-2.5 mb-2.5 border-b-2 border-black">
              <div className="flex items-center min-w-0">
                {labelData.brandLogo ? (
                  <img
                    src={labelData.brandLogo}
                    alt={labelData.brandName}
                    style={{ height: 58, maxWidth: 210 }}
                    className="object-contain block"
                  />
                ) : (
                  <span className="text-lg font-extrabold tracking-tight truncate text-black">
                    {labelData.brandName}
                  </span>
                )}
              </div>
              <div className="text-right leading-snug shrink-0">
                <span className="inline-block bg-black text-white text-[9px] font-extrabold tracking-wider uppercase px-1.5 py-0.5 rounded mb-0.5">
                  Invoice Label
                </span>
                <p className="text-xs font-extrabold text-black">
                  #{labelData.orderNumber}
                </p>
                {labelData.issueDate ? (
                  <p className="text-[10px] font-semibold text-black">
                    {labelData.issueDate}
                  </p>
                ) : null}
              </div>
            </div>

            {/* QR + Invoice Metadata */}
            <div className="flex gap-3 items-center mb-2.5">
              <div
                style={{ width: 112 }}
                className="shrink-0 flex flex-col items-center gap-0.5"
              >
                <div
                  style={{ width: 112, height: 112 }}
                  className="flex items-center justify-center bg-white"
                >
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR for ${labelData.orderNumber}`}
                      style={{
                        width: "100%",
                        height: "100%",
                        imageRendering: "pixelated",
                      }}
                      className="object-contain block"
                    />
                  ) : (
                    <span className="text-[10px] text-black">QR...</span>
                  )}
                </div>
              </div>

              <div className="flex-1 bg-white border border-black rounded-md px-2.5 py-2 text-[10.5px] space-y-1 min-w-0 text-black">
                <div className="flex justify-between gap-2">
                  <span className="text-black font-semibold">Payment:</span>
                  <span className="font-bold text-black text-right truncate">
                    {labelData.paymentMethodText}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-black font-semibold">Status:</span>
                  <span className="font-bold text-black text-right">
                    {labelData.orderStatus}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-black font-semibold">Items:</span>
                  <span className="font-bold text-black text-right">
                    {labelData.totalQty} pcs
                  </span>
                </div>
                {labelData.brandPhone ? (
                  <div className="flex justify-between gap-2">
                    <span className="text-black font-semibold">
                      Support:
                    </span>
                    <span className="font-bold text-black text-right">
                      {labelData.brandPhone}
                    </span>
                  </div>
                ) : null}
                {labelData.courierInfo ? (
                  <div className="flex justify-between gap-2">
                    <span className="text-black font-semibold">
                      Courier:
                    </span>
                    <span className="font-bold text-black text-right truncate">
                      {labelData.courierInfo}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Client / Ship To */}
            <div className="border border-black border-l-[3px] border-l-black rounded-md px-2.5 py-2 mb-2.5 leading-snug text-black">
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-black mb-0.5">
                Bill / Ship To
              </p>
              <p className="text-xs font-normal text-black">
                {labelData.custName} · {labelData.custPhone}
              </p>
              <p className="text-[10.5px] font-medium text-black mt-0.5">
                {labelData.fullAddress || "N/A"}
              </p>
            </div>

            {/* Invoice Totals */}
            <div className="bg-white border border-black rounded-md px-2.5 py-2 mb-2 text-[10.5px] space-y-1 text-black">
              <div className="flex justify-between text-black">
                <span>Subtotal</span>
                <span className="font-semibold text-black">
                  ৳{formatMoney(labelData.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-black">
                <span>Delivery</span>
                <span
                  className={
                    labelData.shippingFee > 0
                      ? "font-semibold text-black"
                      : "font-bold text-black"
                  }
                >
                  {labelData.shippingFee > 0
                    ? `৳${formatMoney(labelData.shippingFee)}`
                    : "FREE"}
                </span>
              </div>
              {labelData.discount > 0 ? (
                <div className="flex justify-between text-black">
                  <span>Discount</span>
                  <span className="font-semibold text-black">
                    -৳{formatMoney(labelData.discount)}
                  </span>
                </div>
              ) : null}
              <div className="border-t-[1.5px] border-black pt-1.5 mt-1 flex justify-between items-center text-xs font-normal text-black">
                <span className="flex items-center gap-1.5 font-normal">
                  Total
                  <span className="border border-black bg-white text-black text-[9px] font-normal px-1.5 py-0.5 rounded">
                    {labelData.paymentBadge}
                  </span>
                </span>
                <span className="text-sm font-normal">৳{formatMoney(labelData.total)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-dashed border-black pt-1.5 flex items-center justify-between text-[9.5px] font-medium text-black">
              <span>{labelData.siteUrlCompact || labelData.brandName}</span>
              <span>Thank you for shopping!</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

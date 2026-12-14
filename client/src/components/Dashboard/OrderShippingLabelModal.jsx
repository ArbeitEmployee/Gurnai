"use client";

import React, { useMemo } from "react";
import jsPDF from "jspdf";
import { FiDownload, FiPrinter, FiX } from "react-icons/fi";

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

const wrapCanvasText = (ctx, text, maxWidth) => {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines = [];
  let current = "";

  const pushBrokenWord = (word) => {
    let chunk = "";
    for (const ch of word) {
      const next = chunk + ch;
      if (ctx.measureText(next).width > maxWidth && chunk) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    if (chunk) current = chunk;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = "";
      }
      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        pushBrokenWord(word);
      }
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
};

const loadCanvasImage = (src) =>
  new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!String(src).startsWith("data:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

export default function OrderShippingLabelModal({
  isOpen,
  order,
  customer,
  brand,
  isCod,
  onClose,
  onPrintHtml,
}) {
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
    };
  }, [order, customer, brand, isCod]);

  if (!isOpen || !order || !labelData) return null;

  const renderLabelImage = async ({ pageWidthMm = 58 } = {}) => {
    const logicalW = 220; // ~58mm at 96dpi
    const padX = 8; // ~2mm padding
    const padY = 8;
    const contentW = logicalW - padX * 2;
    const scale = 4;

    const logoImg = await loadCanvasImage(labelData.brandLogo);

    const measureCanvas = document.createElement("canvas");
    const mCtx = measureCanvas.getContext("2d");
    if (!mCtx) return null;

    const fontRegular = (size) => `400 ${size}px Arial, Helvetica, sans-serif`;
    const fontBold = (size) => `600 ${size}px Arial, Helvetica, sans-serif`;

    // Pre-compute wrapped lines & heights
    const metaRows = [
      { k: "Payment:", v: labelData.paymentMethodText },
      { k: "Status:", v: labelData.orderStatus },
      { k: "Items:", v: `${labelData.totalQty} pcs` },
      ...(labelData.brandPhone ? [{ k: "Support:", v: labelData.brandPhone }] : []),
      ...(labelData.courierInfo ? [{ k: "Courier:", v: labelData.courierInfo }] : []),
    ].map((row) => {
      mCtx.font = fontRegular(9);
      const kW = mCtx.measureText(row.k).width + 6;
      const lines = wrapCanvasText(mCtx, row.v, Math.max(40, contentW - 10 - kW));
      return { ...row, lines };
    });

    mCtx.font = fontRegular(9.5);
    const clientNameLines = wrapCanvasText(
      mCtx,
      `${labelData.custName} · ${labelData.custPhone}`,
      contentW - 12
    );
    mCtx.font = fontRegular(8.5);
    const clientAddrLines = wrapCanvasText(
      mCtx,
      labelData.fullAddress || "N/A",
      contentW - 12
    );

    const headerH = 38;
    const metaH = 8 + metaRows.reduce((acc, r) => acc + r.lines.length * 12.5, 0);
    const clientH = 18 + clientNameLines.length * 12.5 + clientAddrLines.length * 11.5;
    const totRowsCount = labelData.discount > 0 ? 3 : 2;
    const totalsH = 10 + totRowsCount * 13 + 22;
    const footerH = 28;

    const totalLogicalH =
      padY +
      headerH +
      6 +
      metaH +
      6 +
      clientH +
      6 +
      totalsH +
      6 +
      footerH +
      padY;

    const canvas = document.createElement("canvas");
    canvas.width = logicalW * scale;
    canvas.height = Math.ceil(totalLogicalH * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, logicalW, totalLogicalH);
    ctx.fillStyle = "#000000";
    ctx.strokeStyle = "#000000";
    ctx.textBaseline = "top";

    let y = padY;

    // Header
    if (logoImg) {
      const ratio = logoImg.width / Math.max(1, logoImg.height);
      const drawH = 32;
      const drawW = Math.min(96, drawH * ratio);
      const finalH = drawW / ratio;
      ctx.drawImage(logoImg, padX, y + (32 - finalH) / 2, drawW, finalH);
    } else {
      ctx.font = fontBold(13);
      ctx.textAlign = "left";
      ctx.fillText(labelData.brandName, padX, y + 8);
    }

    // Invoice Meta (right)
    ctx.font = fontBold(7.5);
    const tagText = "INVOICE LABEL";
    const tagW = ctx.measureText(tagText).width + 8;
    const tagX = padX + contentW - tagW;
    ctx.lineWidth = 1;
    ctx.strokeRect(tagX, y, tagW, 11);
    ctx.textAlign = "center";
    ctx.fillText(tagText, tagX + tagW / 2, y + 2);

    ctx.textAlign = "right";
    ctx.font = fontBold(10);
    ctx.fillText(`#${labelData.orderNumber}`, padX + contentW, y + 14);
    if (labelData.issueDate) {
      ctx.font = fontRegular(8);
      ctx.fillText(labelData.issueDate, padX + contentW, y + 26);
    }

    y += headerH;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, y - 3);
    ctx.lineTo(padX + contentW, y - 3);
    ctx.stroke();

    y += 3;

    // Meta Box
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, y, contentW, metaH);
    let my = y + 4.5;
    ctx.font = fontRegular(9);
    for (const row of metaRows) {
      ctx.textAlign = "left";
      ctx.fillText(row.k, padX + 5, my);
      ctx.textAlign = "right";
      for (const line of row.lines) {
        ctx.fillText(line, padX + contentW - 5, my);
        my += 12.5;
      }
    }
    y += metaH + 6;

    // Client / Ship To Box
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, y, contentW, clientH);
    ctx.fillRect(padX, y, 2, clientH);
    let cy = y + 5;
    ctx.textAlign = "left";
    ctx.font = fontRegular(7.5);
    ctx.fillText("BILL / SHIP TO", padX + 6, cy);
    cy += 11;
    ctx.font = fontRegular(9.5);
    for (const line of clientNameLines) {
      ctx.fillText(line, padX + 6, cy);
      cy += 12.5;
    }
    ctx.font = fontRegular(8.5);
    for (const line of clientAddrLines) {
      ctx.fillText(line, padX + 6, cy);
      cy += 11.5;
    }
    y += clientH + 6;

    // Totals Box
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, y, contentW, totalsH);
    let ty = y + 5;
    ctx.font = fontRegular(9);
    const drawTotRow = (label, val) => {
      ctx.textAlign = "left";
      ctx.fillText(label, padX + 5, ty);
      ctx.textAlign = "right";
      ctx.fillText(val, padX + contentW - 5, ty);
      ty += 13;
    };
    drawTotRow("Subtotal", `৳${formatMoney(labelData.subtotal)}`);
    drawTotRow(
      "Delivery",
      labelData.shippingFee > 0 ? `৳${formatMoney(labelData.shippingFee)}` : "FREE"
    );
    if (labelData.discount > 0) {
      drawTotRow("Discount", `-৳${formatMoney(labelData.discount)}`);
    }

    ctx.beginPath();
    ctx.moveTo(padX + 5, ty + 1);
    ctx.lineTo(padX + contentW - 5, ty + 1);
    ctx.stroke();
    ty += 5;

    ctx.font = fontRegular(10.5);
    ctx.textAlign = "left";
    ctx.fillText("Total", padX + 5, ty);
    const totalLabelW = ctx.measureText("Total").width;

    ctx.font = fontRegular(7.5);
    const badgeText = String(labelData.paymentBadge || "");
    const badgeW = ctx.measureText(badgeText).width + 8;
    const badgeX = padX + 5 + totalLabelW + 4;
    ctx.strokeRect(badgeX, ty + 0.5, badgeW, 10);
    ctx.textAlign = "center";
    ctx.fillText(badgeText, badgeX + badgeW / 2, ty + 2);

    ctx.font = fontRegular(10.5);
    ctx.textAlign = "right";
    ctx.fillText(`৳${formatMoney(labelData.total)}`, padX + contentW - 5, ty);

    y += totalsH + 6;

    // Footer
    ctx.save();
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(padX + contentW, y);
    ctx.stroke();
    ctx.restore();

    ctx.font = fontRegular(8.5);
    ctx.textAlign = "center";
    ctx.fillText(labelData.siteUrlCompact || labelData.brandName, logicalW / 2, y + 5);
    ctx.fillText("Thank you for shopping!", logicalW / 2, y + 16);

    const pageHeightMm = (totalLogicalH / logicalW) * pageWidthMm;
    // Snap anti-aliased gray pixels to pure #000000 black for deep thermal printing without bolding text
    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imageData.data;
      for (let i = 0; i < pixels.length; i += 4) {
        const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        const val = lum < 225 ? 0 : 255;
        pixels[i] = val;
        pixels[i + 1] = val;
        pixels[i + 2] = val;
        pixels[i + 3] = 255;
      }
      ctx.putImageData(imageData, 0, 0);
    } catch {
      // Ignore tainted canvas errors if an external logo blocks CORS pixel access
    }

    return {
      imgData: canvas.toDataURL("image/png"),
      pageWidthMm,
      pageHeightMm,
    };
  };

  const handlePrint = async () => {
    const rendered = await renderLabelImage({ pageWidthMm: 44 });
    if (rendered?.imgData) {
      const imgHtml = `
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
                width: 100%;
                max-width: 100%;
                height: auto;
                margin: 0;
                padding: 1mm 0;
                background: #ffffff !important;
              }
              .label-img {
                display: block;
                width: 44mm;
                max-width: 100%;
                height: auto;
                margin: 0 auto;
                image-rendering: pixelated;
                image-rendering: crisp-edges;
              }
            </style>
          </head>
          <body>
            <img class="label-img" src="${rendered.imgData}" alt="Invoice Label" />
          </body>
        </html>
      `;
      onPrintHtml?.(`Invoice Label - ${labelData.orderNumber}`, imgHtml);
      return;
    }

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
              forced-color-adjust: none !important;
              color: #000000 !important;
              border-color: #000000 !important;
              opacity: 1 !important;
              -webkit-font-smoothing: none !important;
              font-smooth: never !important;
              text-rendering: optimizeSpeed !important;
            }
            html, body {
              width: 100%;
              max-width: 100%;
              height: auto;
              margin: 0;
              padding: 1mm 0;
              font-family: Arial, Helvetica, sans-serif;
              font-weight: 400;
              color: #000000 !important;
              background: #ffffff !important;
            }
            .label-card {
              width: 44mm;
              max-width: 100%;
              margin: 0 auto;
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
              filter: grayscale(100%) contrast(400%) brightness(75%);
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
                width: 100%;
                max-width: 100%;
                height: auto;
                margin: 0;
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

  const handleSavePdf = async () => {
    const rendered = await renderLabelImage({ pageWidthMm: 58 });
    if (!rendered) return;

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [rendered.pageWidthMm, rendered.pageHeightMm],
    });
    pdf.addImage(rendered.imgData, "PNG", 0, 0, rendered.pageWidthMm, rendered.pageHeightMm);
    pdf.save(`Invoice-Label-${labelData.orderNumber}.pdf`);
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
              onClick={handleSavePdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100 transition-colors"
            >
              <FiDownload className="w-3.5 h-3.5" />
              Save PDF
            </button>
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

            {/* Invoice Metadata */}
            <div className="mb-2.5">
              <div className="w-full bg-white border border-black rounded-md px-2.5 py-2 text-[10.5px] space-y-1 min-w-0 text-black">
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

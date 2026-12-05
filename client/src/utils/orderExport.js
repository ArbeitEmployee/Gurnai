import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  formatShortOrderNumber,
  getOrderCustomerProfile,
} from "./orderPresentation";

const round2 = (value) => Number((Number(value || 0) + Number.EPSILON).toFixed(2));

const formatBdt = (amount) => {
  const num = Number(amount || 0);
  return `BDT ${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDateShort = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const todaySlug = () => new Date().toISOString().split("T")[0];

const formatDateRangeLabel = (from, to) => {
  if (from && to && from === to) return `Single Day: ${formatDateShort(from)}`;
  if (from && to) return `${formatDateShort(from)} to ${formatDateShort(to)}`;
  if (from) return `From ${formatDateShort(from)}`;
  if (to) return `Up to ${formatDateShort(to)}`;
  return "All Time";
};

const buildDateSlug = (from, to) => {
  if (from && to && from === to) return from;
  if (from && to) return `${from}-to-${to}`;
  if (from) return `from-${from}`;
  if (to) return `upto-${to}`;
  return todaySlug();
};

const escapeCsvCell = (value) => {
  const str = String(value ?? "");
  if (str.includes('"') || str.includes(",") || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const downloadCsvRows = (fileName, rows) => {
  const csvContent = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  const blob = new Blob([`\ufeff${csvContent}`], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName.endsWith(".csv") ? fileName : `${fileName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};

const buildAutoFitSheet = (aoa, orientation = "landscape") => {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const colWidths = [];
  aoa.forEach((row) => {
    row.forEach((cell, idx) => {
      const len = String(cell ?? "").length;
      colWidths[idx] = Math.min(Math.max(colWidths[idx] || 10, len + 3), 42);
    });
  });
  ws["!cols"] = colWidths.map((wch) => ({ wch }));
  // A4 paper setup (paperSize: 9 = A4 in Excel)
  ws["!pageSetup"] = {
    paperSize: 9,
    orientation,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  ws["!margins"] = { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 };
  return ws;
};

const downloadExcelWorkbook = (fileName, sheets, orientation = "landscape") => {
  const wb = XLSX.utils.book_new();
  sheets.forEach(({ name, rows }) => {
    const safeName = String(name || "Sheet").slice(0, 31);
    const safeRows = rows.map((row) =>
      row.map((cell) =>
        typeof cell === "string" && cell.length > 32000 ? cell.slice(0, 32000) : cell
      )
    );
    const ws = buildAutoFitSheet(safeRows, orientation);
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  });
  const wbOut = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbOut], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName.endsWith(".xlsx") ? fileName : `${fileName}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
};

const getOrderTypeLabel = (order = {}) => {
  if (order?.isExchange) return "EXCHANGE";
  if (String(order?.orderType || "").toLowerCase() === "manual" || order?.isManual) {
    return "MANUAL";
  }
  return String(order?.source || "ONLINE").toUpperCase();
};

const getOrderItemsSummary = (order = {}) => {
  const items = Array.isArray(order?.items) ? order.items : [];
  if (!items.length) return "-";
  return items
    .map((item) => `${item?.product?.title || item?.title || "Item"} x${item?.quantity || 1}`)
    .join("; ");
};

const getOrderTotal = (order = {}) =>
  round2(order?.total ?? order?.totalAmount ?? order?.pricing?.total ?? 0);

const getOrderSubtotal = (order = {}) =>
  round2(order?.subtotal ?? order?.pricing?.subtotal ?? 0);

const getOrderShipping = (order = {}) =>
  round2(order?.shippingFee ?? order?.shippingCost ?? order?.pricing?.shipping ?? 0);

const getOrderDiscount = (order = {}) =>
  round2(order?.discount ?? order?.pricing?.discount ?? 0);

export const exportOrdersList = ({ format = "csv", orders = [], filters = {} }) => {
  const dateSlug = buildDateSlug(filters.from, filters.to);
  const dateRangeLabel = formatDateRangeLabel(filters.from, filters.to);
  const baseName = `orders-list-${dateSlug}`;

  const statusLabel =
    filters.status && filters.status !== "all" ? filters.status : "All Orders";
  const filterNote = [
    `Date: ${dateRangeLabel}`,
    `Status: ${statusLabel}`,
    filters.search ? `Search: ${filters.search}` : null,
  ]
    .filter(Boolean)
    .join(" | ");

  const totals = orders.reduce(
    (acc, o) => ({
      subtotal: round2(acc.subtotal + getOrderSubtotal(o)),
      shipping: round2(acc.shipping + getOrderShipping(o)),
      discount: round2(acc.discount + getOrderDiscount(o)),
      total: round2(acc.total + getOrderTotal(o)),
    }),
    { subtotal: 0, shipping: 0, discount: 0, total: 0 }
  );

  const summaryRows = [
    ["Metric", "Value"],
    ["Total Orders", orders.length],
    ["Total Subtotal", totals.subtotal],
    ["Total Shipping", totals.shipping],
    ["Total Discount", totals.discount],
    ["Grand Total", totals.total],
    ["Date Range", dateRangeLabel],
    ["Status Filter", statusLabel],
    ["Search Query", filters.search || "-"],
    ["Exported On", formatDateShort(new Date())],
  ];

  const header = [
    "Order #",
    "Date",
    "Customer Name",
    "Phone",
    "Email",
    "Type",
    "Items",
    "Subtotal",
    "Shipping",
    "Discount",
    "Total",
    "Order Status",
    "Payment Method",
    "Payment Status",
    "Courier / Tracking",
  ];

  const body = orders.map((order) => {
    const customer = getOrderCustomerProfile(order);
    const courierInfo =
      order?.courier?.trackingCode ||
      order?.courier?.consignmentId ||
      order?.courier?.providerName ||
      "-";
    return [
      formatShortOrderNumber(order.orderNumber || order._id),
      formatDateShort(order.createdAt),
      customer.name || "Guest",
      customer.phone || "-",
      customer.email || "-",
      getOrderTypeLabel(order),
      getOrderItemsSummary(order),
      getOrderSubtotal(order),
      getOrderShipping(order),
      getOrderDiscount(order),
      getOrderTotal(order),
      order.orderStatus || "pending",
      formatPaymentMethodLabel(order.paymentMethod || order?.paymentDetails?.method),
      formatPaymentStatusLabel(order.paymentStatus),
      courierInfo,
    ];
  });

  const totalRow = [
    `TOTAL (${orders.length})`,
    "",
    "",
    "",
    "",
    "",
    "",
    totals.subtotal,
    totals.shipping,
    totals.discount,
    totals.total,
    "",
    "",
    "",
    "",
  ];

  if (format === "csv") {
    downloadCsvRows(`${baseName}.csv`, [
      ["ORDERS SUMMARY"],
      ...summaryRows,
      [],
      ["ORDER LIST"],
      header,
      ...body,
      totalRow,
    ]);
    return;
  }

  if (format === "excel") {
    downloadExcelWorkbook(`${baseName}.xlsx`, [
      { name: "Orders", rows: [header, ...body, totalRow] },
      { name: "Summary", rows: summaryRows },
    ]);
    return;
  }

  // PDF (A4 Landscape)
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  doc.setFontSize(15);
  doc.text("Order List Report", 28, 36);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(filterNote, 28, 52);
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 64,
    margin: { top: 36, right: 28, bottom: 36, left: 28 },
    head: [["Total Orders", "Subtotal", "Shipping", "Discount", "Grand Total"]],
    body: [
      [
        String(orders.length),
        formatBdt(totals.subtotal),
        formatBdt(totals.shipping),
        formatBdt(totals.discount),
        formatBdt(totals.total),
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [15, 23, 42], fontSize: 8.5 },
    styles: { fontSize: 9, cellPadding: 5, fontStyle: "bold", overflow: "linebreak" },
  });

  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 116) + 14,
    margin: { top: 36, right: 28, bottom: 36, left: 28 },
    tableWidth: "auto",
    head: [["Order #", "Date", "Customer", "Contact", "Type", "Total", "Status", "Payment"]],
    body: [
      ...orders.map((order) => {
        const customer = getOrderCustomerProfile(order);
        const paymentText = `${formatPaymentMethodLabel(
          order.paymentMethod || order?.paymentDetails?.method
        )} (${formatPaymentStatusLabel(order.paymentStatus)})`;
        return [
          formatShortOrderNumber(order.orderNumber || order._id),
          formatDateShort(order.createdAt),
          customer.name || "Guest",
          customer.phone || customer.email || "-",
          getOrderTypeLabel(order),
          formatBdt(getOrderTotal(order)),
          order.orderStatus || "pending",
          paymentText,
        ];
      }),
      [
        `TOTAL (${orders.length})`,
        "",
        "",
        "",
        "",
        formatBdt(totals.total),
        "",
        "",
      ],
    ],
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 4.5, overflow: "linebreak" },
    columnStyles: { 5: { halign: "right" } },
  });

  doc.save(`${baseName}.pdf`);
};

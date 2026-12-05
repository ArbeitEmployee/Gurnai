import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const round2 = (value) => Number((Number(value || 0) + Number.EPSILON).toFixed(2));

const todaySlug = () => new Date().toISOString().split("T")[0];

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

const buildAutoFitSheet = (aoa, orientation = "portrait") => {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const colWidths = [];
  aoa.forEach((row) => {
    row.forEach((cell, idx) => {
      const len = String(cell ?? "").length;
      colWidths[idx] = Math.min(Math.max(colWidths[idx] || 10, len + 3), 42);
    });
  });
  ws["!cols"] = colWidths.map((wch) => ({ wch }));
  ws["!pageSetup"] = {
    paperSize: 9,
    orientation,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  ws["!margins"] = { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 };
  return ws;
};

const downloadExcelWorkbook = (fileName, sheets, orientation = "portrait") => {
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

const getStatusLabel = (row) => {
  const stock = Number(row?.stock || 0);
  const threshold = Number(row?.lowStockThreshold || 0);
  if (stock <= 0) return "Out of Stock";
  if (stock <= threshold) return "Low Stock";
  return "Healthy";
};

export const exportStockReport = ({
  format = "csv",
  rows = [],
  summary = {},
  search = "",
}) => {
  const baseName = `product-stock-report-${todaySlug()}`;
  const totalProducts = rows.length;
  const totalStock = rows.reduce((sum, r) => sum + Number(r.stock || 0), 0);
  const lowStockCount = rows.filter(
    (r) => Number(r.stock || 0) > 0 && Number(r.stock || 0) <= Number(r.lowStockThreshold || 0)
  ).length;
  const outOfStockCount = rows.filter((r) => Number(r.stock || 0) <= 0).length;

  const summaryRows = [
    ["Metric", "Value"],
    ["Products", summary?.count ?? totalProducts],
    ["Total Stock", totalStock],
    ["Low Stock", lowStockCount],
    ["Out of Stock", outOfStockCount],
    ["Search Filter", search || "-"],
  ];

  const header = ["Product", "SKU", "Stock", "Unit", "Low Stock Alert", "Price (Tk)", "Status"];
  const body = rows.map((row) => [
    row.title || "-",
    row.sku || "-",
    Number(row.stock || 0),
    row.unit || "",
    Number(row.lowStockThreshold || 0),
    round2(row.regularPrice),
    getStatusLabel(row),
  ]);

  if (format === "csv") {
    downloadCsvRows(`${baseName}.csv`, [header, ...body]);
    return;
  }

  if (format === "excel") {
    downloadExcelWorkbook(`${baseName}.xlsx`, [
      { name: "Stock Report", rows: [header, ...body] },
      { name: "Summary", rows: summaryRows },
    ]);
    return;
  }

  // PDF (A4)
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  doc.setFontSize(15);
  doc.text("Product Stock Report", 28, 36);
  if (search) {
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Search: ${search}`, 28, 52);
    doc.setTextColor(0);
  }

  autoTable(doc, {
    startY: search ? 64 : 50,
    margin: { top: 36, right: 28, bottom: 36, left: 28 },
    head: [["Products", "Total Stock", "Low Stock", "Out of Stock"]],
    body: [[String(totalProducts), String(totalStock), String(lowStockCount), String(outOfStockCount)]],
    theme: "grid",
    headStyles: { fillColor: [15, 23, 42], fontSize: 8.5 },
    styles: { fontSize: 9, cellPadding: 5, fontStyle: "bold" },
  });

  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 100) + 14,
    margin: { top: 36, right: 28, bottom: 36, left: 28 },
    tableWidth: "auto",
    head: [["Product", "SKU", "Stock", "Low Alert", "Price", "Status"]],
    body: rows.map((row) => [
      row.title || "-",
      row.sku || "-",
      `${Number(row.stock || 0)}${row.unit ? ` ${row.unit}` : ""}`,
      String(Number(row.lowStockThreshold || 0)),
      `BDT ${Number(row.regularPrice || 0).toFixed(2)}`,
      getStatusLabel(row),
    ]),
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 4.5, overflow: "linebreak" },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
    },
  });

  doc.save(`${baseName}.pdf`);
};

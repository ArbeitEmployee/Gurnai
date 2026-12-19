import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const TX_TYPE_LABELS = {
  capital_invest: "Capital Invest",
  profit_added: "Profit Share",
  loss_deducted: "Loss Share",
  capital_refund: "Capital Refund",
  withdraw: "Withdrawal",
};

const formatTxType = (type) => TX_TYPE_LABELS[type] || type || "-";

const isPositiveTx = (type) => type === "capital_invest" || type === "profit_added";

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
  if (from && to && from === to) {
    return `Single Day: ${formatDateShort(from)}`;
  }
  if (from && to) {
    return `${formatDateShort(from)} to ${formatDateShort(to)}`;
  }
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

const sanitizeFileName = (name) =>
  String(name || "export")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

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

const formatCurrencyDisplayLength = (num) =>
  Number(num || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).length;

const buildAutoFitSheet = (
  aoa,
  {
    orientation = "landscape",
    currencyCols = [],
    currencyRowLabels = [],
    headerRows = [0],
    totalRows = [],
  } = {},
) => {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const currencyColSet = new Set(currencyCols);
  const currencyLabelSet = new Set(currencyRowLabels.map((l) => String(l).toLowerCase()));
  const headerSet = new Set(headerRows);
  const totalSet = new Set(totalRows);
  const colWidths = [];

  aoa.forEach((row, rIdx) => {
    const firstLabel = String(row?.[0] ?? "").trim().toLowerCase();
    const isCurrencySummaryRow = currencyLabelSet.has(firstLabel);

    row.forEach((cell, cIdx) => {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c: cIdx });
      const wsCell = ws[addr];
      const isCurrencyCell =
        typeof cell === "number" &&
        (currencyColSet.has(cIdx) || (cIdx === 1 && isCurrencySummaryRow));

      if (wsCell && isCurrencyCell) {
        wsCell.z = "#,##0.00";
      } else if (wsCell && typeof cell === "string") {
        wsCell.t = "s";
      }

      const displayLen = isCurrencyCell
        ? formatCurrencyDisplayLength(cell)
        : String(cell ?? "").length;
      colWidths[cIdx] = Math.min(Math.max(colWidths[cIdx] || 14, displayLen + 5), 48);
    });
  });

  ws["!cols"] = colWidths.map((wch) => ({ wch }));
  ws["!rows"] = aoa.map((row, idx) => {
    const isTotal =
      totalSet.has(idx) || String(row?.[0] ?? "").toUpperCase().startsWith("TOTAL");
    const isHeader = headerSet.has(idx);
    return { hpt: isHeader || isTotal ? 24 : 20 };
  });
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
  sheets.forEach(({ name, rows, options = {} }) => {
    const safeName = String(name || "Sheet").slice(0, 31);
    const safeRows = rows.map((row) =>
      row.map((cell) =>
        typeof cell === "string" && cell.length > 32000 ? cell.slice(0, 32000) : cell
      )
    );
    const ws = buildAutoFitSheet(safeRows, { orientation, ...options });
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

const computeInvestorTotals = (investors = []) =>
  investors.reduce(
    (acc, inv) => ({
      totalInvested: round2(acc.totalInvested + Number(inv.totalInvested || 0)),
      totalProfitEarned: round2(acc.totalProfitEarned + Number(inv.totalProfitEarned || 0)),
      totalWithdrawn: round2(acc.totalWithdrawn + Number(inv.totalWithdrawn || 0)),
      currentBalance: round2(acc.currentBalance + Number(inv.currentBalance || 0)),
    }),
    { totalInvested: 0, totalProfitEarned: 0, totalWithdrawn: 0, currentBalance: 0 }
  );

/**
 * Export Overall Investment Report (Overview + Investors + Optional All Transactions)
 */
export const exportOverallInvestment = ({
  format = "csv",
  overview = {},
  investors = [],
  transactions = [],
  filters = {},
}) => {
  const dateSlug = buildDateSlug(filters.from, filters.to);
  const dateRangeLabel = formatDateRangeLabel(filters.from, filters.to);
  const baseName = `investment-overall-report-${dateSlug}`;
  const totals = computeInvestorTotals(investors);
  const filterNote = [
    `Date: ${dateRangeLabel}`,
    filters.search ? `Search: ${filters.search}` : null,
    filters.status ? `Status: ${filters.status}` : "Status: All",
  ]
    .filter(Boolean)
    .join(" | ");

  const overviewRows = [
    ["Metric", "Value"],
    ["Total Capital Invested", round2(overview?.totalCapitalInvested)],
    ["Total Profit Distributed", round2(overview?.totalProfitDistributed)],
    ["Total Withdrawn", round2(overview?.totalWithdrawn)],
    ["Outstanding Balance", round2(overview?.netOutstandingBalance)],
    ["Investor Count", Number(overview?.investorCount ?? investors.length)],
    ["Date Range", dateRangeLabel],
    ["Applied Filters", filterNote],
    ["Exported On", formatDateShort(new Date())],
  ];

  const investorHeader = [
    "Investor Name",
    "Phone",
    "Email",
    "Status",
    "Capital Invested",
    "Profit Earned",
    "Total Withdrawn",
    "Current Balance",
  ];
  const investorBody = investors.map((inv) => [
    inv.investorId ? `#${inv.investorId} ${inv.name || "-"}` : inv.name || "-",
    inv.phone || "-",
    inv.email || "-",
    inv.status || "active",
    round2(inv.totalInvested),
    round2(inv.totalProfitEarned),
    round2(inv.totalWithdrawn),
    round2(inv.currentBalance),
  ]);
  const investorTotalRow = [
    `TOTAL (${investors.length})`,
    "",
    "",
    "",
    totals.totalInvested,
    totals.totalProfitEarned,
    totals.totalWithdrawn,
    totals.currentBalance,
  ];

  const txHeader = [
    "Date",
    "Investor",
    "Phone",
    "Type",
    "Period",
    "Note / Details",
    "Payment Method",
    "Direction",
    "Amount",
  ];
  const txBody = transactions.map((tx) => {
    const pos = isPositiveTx(tx.type);
    return [
      formatDateShort(tx.date),
      tx.investor?.name || "-",
      tx.investor?.phone || "-",
      formatTxType(tx.type),
      tx.periodLabel || "-",
      tx.note || "-",
      tx.paymentMethod || "Cash",
      pos ? "+" : "-",
      round2(tx.amount),
    ];
  });

  if (format === "csv") {
    const rows = [
      ["INVESTMENT OVERALL SUMMARY"],
      ...overviewRows,
      [],
      ["INVESTORS LIST"],
      investorHeader,
      ...investorBody,
      investorTotalRow,
    ];
    if (transactions.length > 0) {
      rows.push([], ["ALL TRANSACTIONS LEDGER"], txHeader, ...txBody);
    }
    downloadCsvRows(`${baseName}.csv`, rows);
    return;
  }

  if (format === "excel") {
    const overallRows = [
      ["Investment Management - Overall Report"],
      [filterNote],
      [],
      ["INVESTMENT OVERALL SUMMARY"],
      ...overviewRows,
      [],
      ["INVESTORS LIST"],
      investorHeader,
      ...investorBody,
      investorTotalRow,
    ];
    const investorHeaderIndex = 4 + overviewRows.length + 2;
    const investorTotalIndex = overallRows.length - 1;
    const headerRowList = [0, 3, 4, investorHeaderIndex - 1, investorHeaderIndex];

    if (transactions.length > 0) {
      const txSectionTitleIndex = overallRows.length + 1;
      const txHeaderIndex = overallRows.length + 2;
      overallRows.push(
        [],
        ["ALL INVESTORS - TRANSACTION LEDGER"],
        txHeader,
        ...txBody,
      );
      headerRowList.push(txSectionTitleIndex, txHeaderIndex);
    }

    const sheets = [
      {
        name: "Overall Report",
        rows: overallRows,
        options: {
          currencyCols: [4, 5, 6, 7, 8],
          currencyRowLabels: [
            "Total Capital Invested",
            "Total Profit Distributed",
            "Total Withdrawn",
            "Outstanding Balance",
          ],
          headerRows: headerRowList,
          totalRows: [investorTotalIndex],
        },
      },
    ];
    if (transactions.length > 0) {
      sheets.push({
        name: "All Transactions",
        rows: [txHeader, ...txBody],
        options: { currencyCols: [8], headerRows: [0] },
      });
    }
    downloadExcelWorkbook(`${baseName}.xlsx`, sheets);
    return;
  }

  // PDF
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const marginX = 28;
  doc.setFontSize(16);
  doc.text("Investment Management - Overall Report", marginX, 42);
  doc.setFontSize(9.5);
  doc.setTextColor(100);
  doc.text(filterNote, marginX, 60);
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 74,
    margin: { top: 36, right: marginX, bottom: 36, left: marginX },
    head: [["Summary Metric", "Amount / Value"]],
    body: [
      ["Total Capital Invested", formatBdt(overview?.totalCapitalInvested)],
      ["Total Profit Distributed", formatBdt(overview?.totalProfitDistributed)],
      ["Total Withdrawn", formatBdt(overview?.totalWithdrawn)],
      ["Outstanding Balance", formatBdt(overview?.netOutstandingBalance)],
      ["Total Investors", String(overview?.investorCount ?? investors.length)],
    ],
    theme: "grid",
    headStyles: { fillColor: [79, 70, 229], fontSize: 9, cellPadding: 6, valign: "middle" },
    styles: { fontSize: 9, cellPadding: 6, valign: "middle", overflow: "linebreak" },
    columnStyles: { 1: { halign: "right" } },
    didParseCell: (data) => {
      if (data.section === "head" && data.column.index === 1) {
        data.cell.styles.halign = "right";
      }
    },
    tableWidth: 360,
  });

  const overviewInvestorRows = [
    ...investors.map((inv) => [
      inv.investorId ? `#${inv.investorId} ${inv.name || "-"}` : inv.name || "-",
      inv.phone || inv.email || "-",
      inv.status || "active",
      formatBdt(inv.totalInvested),
      formatBdt(inv.totalProfitEarned),
      formatBdt(inv.totalWithdrawn),
      formatBdt(inv.currentBalance),
    ]),
    [
      `TOTAL (${investors.length})`,
      "",
      "",
      formatBdt(totals.totalInvested),
      formatBdt(totals.totalProfitEarned),
      formatBdt(totals.totalWithdrawn),
      formatBdt(totals.currentBalance),
    ],
  ];
  const overviewTotalRowIndex = overviewInvestorRows.length - 1;
  const overviewRightCols = new Set([3, 4, 5, 6]);

  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 180) + 18,
    margin: { top: 36, right: marginX, bottom: 36, left: marginX },
    tableWidth: "auto",
    head: [
      ["Investor", "Contact", "Status", "Capital Invested", "Profit Earned", "Total Withdrawn", "Current Balance"],
    ],
    body: overviewInvestorRows,
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5, cellPadding: 6, valign: "middle" },
    styles: { fontSize: 8.5, cellPadding: 6, valign: "middle", overflow: "linebreak" },
    columnStyles: {
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "head" && overviewRightCols.has(data.column.index)) {
        data.cell.styles.halign = "right";
      }
      if (data.section === "body" && data.row.index === overviewTotalRowIndex) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [236, 253, 245];
        data.cell.styles.textColor = [15, 23, 42];
        data.cell.styles.lineWidth = { top: 0.75, bottom: 0.75, left: 0, right: 0 };
        data.cell.styles.lineColor = [148, 163, 184];
      }
    },
  });

  if (transactions.length > 0) {
    doc.addPage();
    doc.setFontSize(13);
    doc.text("All Investors - Transaction Ledger", marginX, 40);

    autoTable(doc, {
      startY: 54,
      margin: { top: 36, right: marginX, bottom: 36, left: marginX },
      tableWidth: "auto",
      head: [["Date", "Investor", "Type", "Period / Note", "Method", "Amount"]],
      body: transactions.map((tx) => {
        const pos = isPositiveTx(tx.type);
        const detail = [tx.periodLabel ? `[${tx.periodLabel}]` : "", tx.note || ""]
          .filter(Boolean)
          .join(" ") || "-";
        return [
          formatDateShort(tx.date),
          tx.investor?.name || "-",
          formatTxType(tx.type),
          detail,
          tx.paymentMethod || "Cash",
          `${pos ? "+" : "-"} ${formatBdt(tx.amount)}`,
        ];
      }),
      theme: "striped",
      headStyles: { fillColor: [30, 41, 59], fontSize: 8.5, cellPadding: 6, valign: "middle" },
      styles: { fontSize: 8.5, cellPadding: 6, valign: "middle", overflow: "linebreak" },
      columnStyles: { 5: { halign: "right" } },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index === 5) {
          data.cell.styles.halign = "right";
        }
      },
    });
  }

  doc.save(`${baseName}.pdf`);
};

/**
 * Export Filtered Investors Table Only
 */
export const exportInvestorsTable = ({ format = "csv", investors = [], filters = {} }) => {
  const dateSlug = buildDateSlug(filters.from, filters.to);
  const dateRangeLabel = formatDateRangeLabel(filters.from, filters.to);
  const baseName = `investors-list-${dateSlug}`;
  const totals = computeInvestorTotals(investors);
  const filterNote = [
    `Date: ${dateRangeLabel}`,
    filters.search ? `Search: ${filters.search}` : null,
    filters.status ? `Status: ${filters.status}` : "Status: All",
  ]
    .filter(Boolean)
    .join(" | ");

  const header = [
    "Investor Name",
    "Phone",
    "Email",
    "Status",
    "Capital Invested",
    "Profit Earned",
    "Total Withdrawn",
    "Current Balance",
  ];
  const body = investors.map((inv) => [
    inv.name || "-",
    inv.phone || "-",
    inv.email || "-",
    inv.status || "active",
    round2(inv.totalInvested),
    round2(inv.totalProfitEarned),
    round2(inv.totalWithdrawn),
    round2(inv.currentBalance),
  ]);
  const totalRow = [
    `TOTAL (${investors.length})`,
    "",
    "",
    "",
    totals.totalInvested,
    totals.totalProfitEarned,
    totals.totalWithdrawn,
    totals.currentBalance,
  ];

  if (format === "csv") {
    downloadCsvRows(`${baseName}.csv`, [header, ...body, totalRow]);
    return;
  }

  if (format === "excel") {
    const excelRows = [
      ["Investors Summary List"],
      [filterNote],
      [],
      header,
      ...body,
      totalRow,
    ];
    downloadExcelWorkbook(`${baseName}.xlsx`, [
      {
        name: "Investors",
        rows: excelRows,
        options: {
          currencyCols: [4, 5, 6, 7],
          headerRows: [0, 3],
          totalRows: [excelRows.length - 1],
        },
      },
    ]);
    return;
  }

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const marginX = 28;
  doc.setFontSize(15);
  doc.text("Investors Summary List", marginX, 40);
  doc.setFontSize(9.5);
  doc.setTextColor(100);
  doc.text(filterNote, marginX, 58);
  doc.setTextColor(0);

  const investorPdfRows = [
    ...investors.map((inv) => [
      inv.name || "-",
      inv.phone || "-",
      inv.email || "-",
      inv.status || "active",
      formatBdt(inv.totalInvested),
      formatBdt(inv.totalProfitEarned),
      formatBdt(inv.totalWithdrawn),
      formatBdt(inv.currentBalance),
    ]),
    [
      `TOTAL (${investors.length})`,
      "",
      "",
      "",
      formatBdt(totals.totalInvested),
      formatBdt(totals.totalProfitEarned),
      formatBdt(totals.totalWithdrawn),
      formatBdt(totals.currentBalance),
    ],
  ];
  const investorTotalRowIndex = investorPdfRows.length - 1;
  const investorRightCols = new Set([4, 5, 6, 7]);

  autoTable(doc, {
    startY: 72,
    margin: { top: 36, right: marginX, bottom: 36, left: marginX },
    tableWidth: "auto",
    head: [
      ["Investor", "Phone", "Email", "Status", "Capital Invested", "Profit Earned", "Total Withdrawn", "Current Balance"],
    ],
    body: investorPdfRows,
    theme: "striped",
    headStyles: { fillColor: [79, 70, 229], fontSize: 8.5, cellPadding: 6, valign: "middle" },
    styles: { fontSize: 8.5, cellPadding: 6, valign: "middle", overflow: "linebreak" },
    columnStyles: {
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
      7: { halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "head" && investorRightCols.has(data.column.index)) {
        data.cell.styles.halign = "right";
      }
      if (data.section === "body" && data.row.index === investorTotalRowIndex) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [236, 253, 245];
        data.cell.styles.textColor = [15, 23, 42];
        data.cell.styles.lineWidth = { top: 0.75, bottom: 0.75, left: 0, right: 0 };
        data.cell.styles.lineColor = [148, 163, 184];
      }
    },
  });

  doc.save(`${baseName}.pdf`);
};

/**
 * Export Single Investor Statement & Transaction History
 */
export const exportInvestorStatement = ({
  format = "csv",
  investor = {},
  transactions = [],
  filterType = "",
  from = "",
  to = "",
}) => {
  const dateSlug = buildDateSlug(from, to);
  const dateRangeLabel = formatDateRangeLabel(from, to);
  const slug = sanitizeFileName(investor?.name || "investor");
  const baseName = `investor-statement-${slug}-${dateSlug}`;
  const filterLabel = filterType ? formatTxType(filterType) : "All Transactions";

  const summaryRows = [
    ["Field", "Value"],
    ["Investor Name", investor?.name || "-"],
    ["Status", investor?.status || "active"],
    ["Phone", investor?.phone || "N/A"],
    ["Email", investor?.email || "N/A"],
    ["Total Capital Invested", round2(investor?.totalInvested)],
    ["Total Profit Received", round2(investor?.totalProfitEarned)],
    ["Total Withdrawn", round2(investor?.totalWithdrawn)],
    ["Current Balance", round2(investor?.currentBalance)],
    ["Date Range", dateRangeLabel],
    ["Transaction Filter", filterLabel],
    ["Exported On", formatDateShort(new Date())],
  ];

  const txHeader = ["Date", "Type", "Period", "Details / Note", "Payment Method", "Direction", "Amount"];
  const txBody = transactions.map((tx) => {
    const pos = isPositiveTx(tx.type);
    return [
      formatDateShort(tx.date),
      formatTxType(tx.type),
      tx.periodLabel || "-",
      tx.note || "-",
      tx.paymentMethod || "Cash",
      pos ? "+" : "-",
      round2(tx.amount),
    ];
  });

  if (format === "csv") {
    const rows = [
      ["INVESTOR STATEMENT"],
      ...summaryRows,
      [],
      ["TRANSACTION HISTORY"],
      txHeader,
      ...txBody,
    ];
    downloadCsvRows(`${baseName}.csv`, rows);
    return;
  }

  if (format === "excel") {
    const statementTxRows =
      txBody.length > 0 ? txBody : [["-", "No transactions found", "-", "-", "-", "-", 0]];
    const statementRows = [
      [`Investor Statement: ${investor?.name || "Investor"}`],
      [],
      ["INVESTOR SUMMARY"],
      ...summaryRows,
      [],
      ["TRANSACTION HISTORY"],
      txHeader,
      ...statementTxRows,
    ];
    const txHeaderIndex = 3 + summaryRows.length + 2;
    downloadExcelWorkbook(
      `${baseName}.xlsx`,
      [
        {
          name: "Investor Statement",
          rows: statementRows,
          options: {
            currencyCols: [6],
            currencyRowLabels: [
              "Total Capital Invested",
              "Total Profit Received",
              "Total Withdrawn",
              "Current Balance",
            ],
            headerRows: [0, 2, 3, txHeaderIndex - 1, txHeaderIndex],
          },
        },
      ],
      "portrait",
    );
    return;
  }

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const marginX = 28;
  doc.setFontSize(16);
  doc.text(`Investor Statement: ${investor?.name || "Investor"}`, marginX, 42);
  doc.setFontSize(9.5);
  doc.setTextColor(100);
  doc.text(
    `Status: ${investor?.status || "active"}  |  Phone: ${investor?.phone || "N/A"}  |  Email: ${investor?.email || "N/A"}`,
    marginX,
    60
  );
  doc.text(`Date: ${dateRangeLabel}  |  Filter: ${filterLabel}`, marginX, 75);
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 90,
    margin: { top: 36, right: marginX, bottom: 36, left: marginX },
    head: [["Total Capital Invested", "Total Profit Received", "Total Withdrawn", "Current Balance"]],
    body: [
      [
        formatBdt(investor?.totalInvested),
        formatBdt(investor?.totalProfitEarned),
        formatBdt(investor?.totalWithdrawn),
        formatBdt(investor?.currentBalance),
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [79, 70, 229], fontSize: 8.5, cellPadding: 6, valign: "middle" },
    styles: { fontSize: 9, cellPadding: 6, fontStyle: "bold", valign: "middle", overflow: "linebreak" },
  });

  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 150) + 18,
    margin: { top: 36, right: marginX, bottom: 36, left: marginX },
    tableWidth: "auto",
    head: [["Date", "Type", "Period / Details", "Method", "Amount"]],
    body:
      transactions.length > 0
        ? transactions.map((tx) => {
            const pos = isPositiveTx(tx.type);
            const detail = [tx.periodLabel ? `[${tx.periodLabel}]` : "", tx.note || ""]
              .filter(Boolean)
              .join(" ") || "-";
            return [
              formatDateShort(tx.date),
              formatTxType(tx.type),
              detail,
              tx.paymentMethod || "Cash",
              `${pos ? "+" : "-"} ${formatBdt(tx.amount)}`,
            ];
          })
        : [["-", "No transactions found", "-", "-", "-"]],
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59], fontSize: 8.5, cellPadding: 6, valign: "middle" },
    styles: { fontSize: 8.5, cellPadding: 6, valign: "middle", overflow: "linebreak" },
    columnStyles: { 4: { halign: "right" } },
    didParseCell: (data) => {
      if (data.section === "head" && data.column.index === 4) {
        data.cell.styles.halign = "right";
      }
    },
  });

  doc.save(`${baseName}.pdf`);
};

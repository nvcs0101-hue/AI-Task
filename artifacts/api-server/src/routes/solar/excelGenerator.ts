import ExcelJS from "exceljs";

interface ExtractedBillData {
  customerName?: string | null;
  consumerNumber?: string | null;
  address?: string | null;
  meterNumber?: string | null;
  billingMonth?: string | null;
  unitsConsumed?: number | null;
  connectedLoad?: number | null;
  tariffCategory?: string | null;
  billAmount?: number | null;
  ratePerUnit?: number | null;
  numberOfDays?: number | null;
  peakUnits?: number | null;
  offPeakUnits?: number | null;
  discom?: string | null;
  state?: string | null;
  notes?: string | null;
}

export async function generateSolarExcel(data: ExtractedBillData): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Energybae";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Solar Load Calculator", {
    pageSetup: { paperSize: 9, orientation: "portrait" },
  });

  // Column widths
  sheet.columns = [
    { key: "A", width: 35 },
    { key: "B", width: 25 },
    { key: "C", width: 30 },
    { key: "D", width: 25 },
  ];

  const titleFont = { name: "Calibri", size: 16, bold: true, color: { argb: "FFFFFFFF" } };
  const headerFont = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  const labelFont = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1A3C2E" } };
  const valueFont = { name: "Calibri", size: 10, color: { argb: "FF1A1A1A" } };
  const calcFont = { name: "Calibri", size: 10, bold: true, color: { argb: "FFD97706" } };

  const orangeFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD97706" },
  };
  const greenFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1A6B3C" },
  };
  const lightGreenFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFE8F5E9" },
  };
  const lightOrangeFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFFFF8E1" },
  };
  const lightGrayFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF5F5F5" },
  };
  const highlightFill: ExcelJS.Fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFFFF3CD" },
  };

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFCCCCCC" } },
    left: { style: "thin", color: { argb: "FFCCCCCC" } },
    bottom: { style: "thin", color: { argb: "FFCCCCCC" } },
    right: { style: "thin", color: { argb: "FFCCCCCC" } },
  };

  const thickBorder: Partial<ExcelJS.Borders> = {
    top: { style: "medium", color: { argb: "FFD97706" } },
    left: { style: "medium", color: { argb: "FFD97706" } },
    bottom: { style: "medium", color: { argb: "FFD97706" } },
    right: { style: "medium", color: { argb: "FFD97706" } },
  };

  // ──────────────────────────────────────────
  // TITLE SECTION
  // ──────────────────────────────────────────
  sheet.mergeCells("A1:D1");
  const titleCell = sheet.getCell("A1");
  titleCell.value = "ENERGYBAE — Solar Load Calculator";
  titleCell.font = titleFont;
  titleCell.fill = orangeFill;
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  titleCell.border = thinBorder;
  sheet.getRow(1).height = 36;

  sheet.mergeCells("A2:D2");
  const subtitleCell = sheet.getCell("A2");
  subtitleCell.value = "Empowering People with Renewable Energy Solutions | energybae.in";
  subtitleCell.font = { name: "Calibri", size: 9, italic: true, color: { argb: "FFFFFFFF" } };
  subtitleCell.fill = greenFill;
  subtitleCell.alignment = { horizontal: "center", vertical: "middle" };
  subtitleCell.border = thinBorder;
  sheet.getRow(2).height = 18;

  sheet.addRow([]); // blank row 3
  sheet.getRow(3).height = 8;

  // ──────────────────────────────────────────
  // SECTION 1: CUSTOMER INFORMATION
  // ──────────────────────────────────────────
  sheet.mergeCells("A4:D4");
  const custHeader = sheet.getCell("A4");
  custHeader.value = "SECTION 1 — CUSTOMER INFORMATION";
  custHeader.font = headerFont;
  custHeader.fill = greenFill;
  custHeader.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  custHeader.border = thinBorder;
  sheet.getRow(4).height = 22;

  const customerFields: [string, string, unknown][] = [
    ["Customer Name", "B5", data.customerName ?? ""],
    ["Consumer Number", "B6", data.consumerNumber ?? ""],
    ["Service Address", "B7", data.address ?? ""],
    ["Meter Number", "B8", data.meterNumber ?? ""],
    ["Distribution Company (DISCOM)", "B9", data.discom ?? ""],
    ["State", "B10", data.state ?? ""],
    ["Tariff Category", "B11", data.tariffCategory ?? ""],
  ];

  const customerRows = [5, 6, 7, 8, 9, 10, 11];
  const labels = [
    "Customer Name",
    "Consumer Number",
    "Service Address",
    "Meter Number",
    "Distribution Company (DISCOM)",
    "State",
    "Tariff Category",
  ];
  const values = [
    data.customerName ?? "",
    data.consumerNumber ?? "",
    data.address ?? "",
    data.meterNumber ?? "",
    data.discom ?? "",
    data.state ?? "",
    data.tariffCategory ?? "",
  ];

  customerRows.forEach((rowNum, i) => {
    const labelCell = sheet.getCell(`A${rowNum}`);
    labelCell.value = labels[i];
    labelCell.font = labelFont;
    labelCell.fill = lightGreenFill;
    labelCell.border = thinBorder;
    labelCell.alignment = { vertical: "middle", indent: 1 };

    sheet.mergeCells(`B${rowNum}:D${rowNum}`);
    const valCell = sheet.getCell(`B${rowNum}`);
    valCell.value = values[i];
    valCell.font = valueFont;
    valCell.fill = lightGrayFill;
    valCell.border = thinBorder;
    valCell.alignment = { vertical: "middle", indent: 1 };
    sheet.getRow(rowNum).height = 18;
  });

  sheet.getRow(12).height = 8; // spacer

  // ──────────────────────────────────────────
  // SECTION 2: ELECTRICITY BILL DATA
  // ──────────────────────────────────────────
  sheet.mergeCells("A13:D13");
  const billHeader = sheet.getCell("A13");
  billHeader.value = "SECTION 2 — ELECTRICITY BILL DATA";
  billHeader.font = headerFont;
  billHeader.fill = greenFill;
  billHeader.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  billHeader.border = thinBorder;
  sheet.getRow(13).height = 22;

  // Col headers
  const colHeaderRow = sheet.getRow(14);
  ["Field", "Value", "Unit", "Notes"].forEach((h, i) => {
    const cell = colHeaderRow.getCell(i + 1);
    cell.value = h;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = orangeFill;
    cell.border = thinBorder;
    cell.alignment = { horizontal: "center", vertical: "middle" };
  });
  sheet.getRow(14).height = 20;

  const billFields: [string, unknown, string, string][] = [
    ["Billing Month / Period", data.billingMonth ?? "", "", ""],
    ["Units Consumed", data.unitsConsumed ?? "", "kWh", "Total electricity consumed this billing cycle"],
    ["Connected / Sanctioned Load", data.connectedLoad ?? "", "kW", "Maximum load authorized"],
    ["Total Bill Amount", data.billAmount ?? "", "INR ₹", "Amount before any subsidy"],
    ["Effective Rate per Unit", data.ratePerUnit ?? "", "INR/kWh", "Average rate incl. all charges"],
    ["Billing Period (Days)", data.numberOfDays ?? "", "days", ""],
    ["Peak Hours Units", data.peakUnits ?? "N/A", "kWh", "If time-of-use metering"],
    ["Off-Peak Units", data.offPeakUnits ?? "N/A", "kWh", "If time-of-use metering"],
  ];

  billFields.forEach(([label, value, unit, note], i) => {
    const rowNum = 15 + i;
    const row = sheet.getRow(rowNum);

    const labelCell = row.getCell(1);
    labelCell.value = label;
    labelCell.font = labelFont;
    labelCell.fill = i % 2 === 0 ? lightOrangeFill : lightGrayFill;
    labelCell.border = thinBorder;
    labelCell.alignment = { vertical: "middle", indent: 1 };

    const valCell = row.getCell(2);
    valCell.value = value;
    valCell.font = valueFont;
    valCell.fill = i % 2 === 0 ? lightOrangeFill : lightGrayFill;
    valCell.border = thinBorder;
    valCell.alignment = { horizontal: "center", vertical: "middle" };

    const unitCell = row.getCell(3);
    unitCell.value = unit;
    unitCell.font = { name: "Calibri", size: 9, italic: true, color: { argb: "FF666666" } };
    unitCell.fill = i % 2 === 0 ? lightOrangeFill : lightGrayFill;
    unitCell.border = thinBorder;
    unitCell.alignment = { horizontal: "center", vertical: "middle" };

    const noteCell = row.getCell(4);
    noteCell.value = note;
    noteCell.font = { name: "Calibri", size: 8, italic: true, color: { argb: "FF888888" } };
    noteCell.fill = i % 2 === 0 ? lightOrangeFill : lightGrayFill;
    noteCell.border = thinBorder;
    noteCell.alignment = { vertical: "middle", indent: 1, wrapText: true };

    row.height = 18;
  });

  sheet.getRow(23).height = 8; // spacer

  // ──────────────────────────────────────────
  // SECTION 3: SOLAR SYSTEM CALCULATIONS
  // ──────────────────────────────────────────
  const unitsConsumed = data.unitsConsumed ?? 0;
  const billAmount = data.billAmount ?? 0;
  const ratePerUnit = data.ratePerUnit ?? (unitsConsumed > 0 ? billAmount / unitsConsumed : 0);

  // Solar calculations
  const avgDailyUsage = unitsConsumed / (data.numberOfDays ?? 30);
  const peakSunHours = 5; // Average for India
  const systemEfficiency = 0.8;
  const recommendedSystemSize = Math.ceil((avgDailyUsage / (peakSunHours * systemEfficiency)) * 10) / 10;

  // Annual projections
  const annualUnitsConsumed = unitsConsumed * 12;
  const solarUnitsGenerated = recommendedSystemSize * peakSunHours * systemEfficiency * 365;
  const annualBillCurrent = billAmount * 12;
  const solarCoverage = Math.min(100, Math.round((solarUnitsGenerated / annualUnitsConsumed) * 100));
  const estimatedAnnualSavings = Math.round(annualBillCurrent * (solarCoverage / 100) * 0.9);
  const estimatedSystemCost = recommendedSystemSize * 60000; // ~60,000 INR per kW installed
  const paybackPeriodYears = estimatedSystemCost / estimatedAnnualSavings;
  const roi25Year = (estimatedAnnualSavings * 25) - estimatedSystemCost;

  sheet.mergeCells("A24:D24");
  const calcHeader = sheet.getCell("A24");
  calcHeader.value = "SECTION 3 — SOLAR SYSTEM RECOMMENDATION & ROI";
  calcHeader.font = headerFont;
  calcHeader.fill = greenFill;
  calcHeader.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  calcHeader.border = thinBorder;
  sheet.getRow(24).height = 22;

  const calcFields: [string, unknown, string, string][] = [
    ["Average Daily Consumption", avgDailyUsage.toFixed(2), "kWh/day", ""],
    ["Peak Sun Hours (India Avg)", peakSunHours, "hours/day", "Location-adjusted"],
    ["System Efficiency Factor", `${(systemEfficiency * 100).toFixed(0)}%`, "", "Accounting for losses"],
    ["", "", "", ""],
    ["RECOMMENDED SOLAR SYSTEM SIZE", recommendedSystemSize, "kWp", "Based on your consumption pattern"],
    ["Annual Solar Generation (Est.)", Math.round(solarUnitsGenerated), "kWh/year", "At recommended system size"],
    ["Solar Coverage of Your Load", `${solarCoverage}%`, "", ""],
    ["", "", "", ""],
    ["Current Annual Bill", `₹${annualBillCurrent.toLocaleString("en-IN")}`, "INR/year", ""],
    ["Estimated Annual Savings", `₹${estimatedAnnualSavings.toLocaleString("en-IN")}`, "INR/year", "90% of solar-covered bill"],
    ["Estimated System Cost", `₹${estimatedSystemCost.toLocaleString("en-IN")}`, "INR", `~₹60,000 per kWp installed`],
    ["Simple Payback Period", `${paybackPeriodYears.toFixed(1)} years`, "", ""],
    ["25-Year Net Savings", `₹${roi25Year.toLocaleString("en-IN")}`, "INR", "After system cost"],
  ];

  calcFields.forEach(([label, value, unit, note], i) => {
    const rowNum = 25 + i;
    const row = sheet.getRow(rowNum);

    if (!label) {
      row.height = 6;
      return;
    }

    const isKeyRow = label.startsWith("RECOMMENDED") || label.startsWith("Estimated Annual");
    const fill = isKeyRow ? highlightFill : (i % 2 === 0 ? lightGreenFill : lightGrayFill);

    const labelCell = row.getCell(1);
    labelCell.value = label;
    labelCell.font = isKeyRow ? { ...calcFont, size: 11 } : labelFont;
    labelCell.fill = fill;
    labelCell.border = isKeyRow ? thickBorder : thinBorder;
    labelCell.alignment = { vertical: "middle", indent: 1 };

    const valCell = row.getCell(2);
    valCell.value = value;
    valCell.font = isKeyRow ? { ...calcFont, size: 11 } : valueFont;
    valCell.fill = fill;
    valCell.border = isKeyRow ? thickBorder : thinBorder;
    valCell.alignment = { horizontal: "center", vertical: "middle" };

    const unitCell = row.getCell(3);
    unitCell.value = unit;
    unitCell.font = { name: "Calibri", size: 9, italic: true, color: { argb: "FF666666" } };
    unitCell.fill = fill;
    unitCell.border = isKeyRow ? thickBorder : thinBorder;
    unitCell.alignment = { horizontal: "center", vertical: "middle" };

    const noteCell = row.getCell(4);
    noteCell.value = note;
    noteCell.font = { name: "Calibri", size: 8, italic: true, color: { argb: "FF888888" } };
    noteCell.fill = fill;
    noteCell.border = isKeyRow ? thickBorder : thinBorder;
    noteCell.alignment = { vertical: "middle", indent: 1, wrapText: true };

    row.height = isKeyRow ? 22 : 18;
  });

  const lastCalcRow = 25 + calcFields.length;
  sheet.getRow(lastCalcRow).height = 8; // spacer

  // ──────────────────────────────────────────
  // SECTION 4: AI NOTES
  // ──────────────────────────────────────────
  if (data.notes) {
    sheet.mergeCells(`A${lastCalcRow + 1}:D${lastCalcRow + 1}`);
    const notesHeader = sheet.getCell(`A${lastCalcRow + 1}`);
    notesHeader.value = "NOTES FROM AI ANALYSIS";
    notesHeader.font = headerFont;
    notesHeader.fill = orangeFill;
    notesHeader.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
    notesHeader.border = thinBorder;
    sheet.getRow(lastCalcRow + 1).height = 20;

    sheet.mergeCells(`A${lastCalcRow + 2}:D${lastCalcRow + 2}`);
    const notesCell = sheet.getCell(`A${lastCalcRow + 2}`);
    notesCell.value = data.notes;
    notesCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF444444" } };
    notesCell.fill = lightOrangeFill;
    notesCell.border = thinBorder;
    notesCell.alignment = { vertical: "middle", indent: 1, wrapText: true };
    sheet.getRow(lastCalcRow + 2).height = 36;
  }

  // ──────────────────────────────────────────
  // FOOTER
  // ──────────────────────────────────────────
  const footerRow = lastCalcRow + (data.notes ? 4 : 2);
  sheet.mergeCells(`A${footerRow}:D${footerRow}`);
  const footerCell = sheet.getCell(`A${footerRow}`);
  footerCell.value =
    "Generated by Energybae Solar Load Calculator | www.energybae.in | energybae.co@gmail.com | +91 9112233120";
  footerCell.font = { name: "Calibri", size: 8, italic: true, color: { argb: "FFFFFFFF" } };
  footerCell.fill = greenFill;
  footerCell.alignment = { horizontal: "center", vertical: "middle" };
  footerCell.border = thinBorder;
  sheet.getRow(footerRow).height = 16;

  const buf = await workbook.xlsx.writeBuffer();
  return Buffer.from(buf);
}

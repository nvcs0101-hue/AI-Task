import { Router } from "express";
import multer from "multer";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { extractBillFromText, extractBillFromImage } from "./billExtractor.js";
import { generateSolarExcel } from "./excelGenerator.js";
import { db } from "@workspace/db";
import { billRecordsTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF and image files are supported (PDF, JPG, PNG, WEBP)"));
    }
  },
});

// POST /api/solar/extract-bill
router.post("/extract-bill", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded. Please upload a PDF or image file." });
      return;
    }

    const { buffer, mimetype, originalname } = req.file;
    req.log.info({ fileName: originalname, mimeType: mimetype, size: buffer.length }, "Processing bill");

    let extractedData;

    if (mimetype === "application/pdf") {
      // Extract text from PDF and send to AI
      const pdfData = await pdfParse(buffer);
      const text = pdfData.text.trim();
      
      if (!text || text.length < 50) {
        // PDF might be image-based — try to handle as-is with a note
        req.log.warn("PDF appears to be image-based or has minimal text content");
        extractedData = await extractBillFromText(
          `[This appears to be an image-based PDF. Limited text was extracted: ${text.slice(0, 500)}]`
        );
      } else {
        extractedData = await extractBillFromText(text);
      }
    } else {
      // Image: send directly to OpenAI vision
      extractedData = await extractBillFromImage(buffer, mimetype);
    }

    // Calculate solar recommendations
    const unitsConsumed = extractedData.unitsConsumed ?? 0;
    const billAmount = extractedData.billAmount ?? 0;
    const numberOfDays = extractedData.numberOfDays ?? 30;
    const avgDailyUsage = unitsConsumed / numberOfDays;
    const peakSunHours = 5;
    const systemEfficiency = 0.8;
    const recommendedSystemSize =
      avgDailyUsage > 0
        ? Math.ceil((avgDailyUsage / (peakSunHours * systemEfficiency)) * 10) / 10
        : null;
    const annualBill = billAmount * 12;
    const estimatedAnnualSavings = recommendedSystemSize ? Math.round(annualBill * 0.8) : null;

    // Save to DB
    await db.insert(billRecordsTable).values({
      customerName: extractedData.customerName ?? null,
      consumerNumber: extractedData.consumerNumber ?? null,
      address: extractedData.address ?? null,
      meterNumber: extractedData.meterNumber ?? null,
      billingMonth: extractedData.billingMonth ?? null,
      unitsConsumed: extractedData.unitsConsumed ?? null,
      connectedLoad: extractedData.connectedLoad ?? null,
      tariffCategory: extractedData.tariffCategory ?? null,
      billAmount: extractedData.billAmount ?? null,
      ratePerUnit: extractedData.ratePerUnit ?? null,
      numberOfDays: extractedData.numberOfDays ?? null,
      peakUnits: extractedData.peakUnits ?? null,
      offPeakUnits: extractedData.offPeakUnits ?? null,
      discom: extractedData.discom ?? null,
      state: extractedData.state ?? null,
      notes: extractedData.notes ?? null,
      recommendedSystemSize,
      estimatedAnnualSavings,
    });

    res.json(extractedData);
  } catch (err) {
    req.log.error({ err }, "Error extracting bill data");
    res.status(500).json({ error: "Failed to extract bill data. Please try again." });
  }
});

// POST /api/solar/generate-excel
router.post("/generate-excel", async (req, res) => {
  try {
    const data = req.body;
    const excelBuffer = await generateSolarExcel(data);

    const fileName = `energybae-solar-report-${Date.now()}.xlsx`;
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader("Content-Length", excelBuffer.length);
    res.send(excelBuffer);
  } catch (err) {
    req.log.error({ err }, "Error generating Excel");
    res.status(500).json({ error: "Failed to generate Excel report. Please try again." });
  }
});

// GET /api/solar/history
router.get("/history", async (req, res) => {
  try {
    const records = await db
      .select({
        id: billRecordsTable.id,
        customerName: billRecordsTable.customerName,
        consumerNumber: billRecordsTable.consumerNumber,
        billingMonth: billRecordsTable.billingMonth,
        unitsConsumed: billRecordsTable.unitsConsumed,
        connectedLoad: billRecordsTable.connectedLoad,
        billAmount: billRecordsTable.billAmount,
        recommendedSystemSize: billRecordsTable.recommendedSystemSize,
        estimatedAnnualSavings: billRecordsTable.estimatedAnnualSavings,
        createdAt: billRecordsTable.createdAt,
      })
      .from(billRecordsTable)
      .orderBy(desc(billRecordsTable.createdAt))
      .limit(50);

    res.json(records.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error({ err }, "Error fetching history");
    res.status(500).json({ error: "Failed to fetch history." });
  }
});

export default router;

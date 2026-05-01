import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const billRecordsTable = pgTable("bill_records", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name"),
  consumerNumber: text("consumer_number"),
  address: text("address"),
  meterNumber: text("meter_number"),
  billingMonth: text("billing_month"),
  unitsConsumed: real("units_consumed"),
  connectedLoad: real("connected_load"),
  tariffCategory: text("tariff_category"),
  billAmount: real("bill_amount"),
  ratePerUnit: real("rate_per_unit"),
  numberOfDays: real("number_of_days"),
  peakUnits: real("peak_units"),
  offPeakUnits: real("off_peak_units"),
  discom: text("discom"),
  state: text("state"),
  notes: text("notes"),
  recommendedSystemSize: real("recommended_system_size"),
  estimatedAnnualSavings: real("estimated_annual_savings"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBillRecordSchema = createInsertSchema(billRecordsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertBillRecord = z.infer<typeof insertBillRecordSchema>;
export type BillRecord = typeof billRecordsTable.$inferSelect;

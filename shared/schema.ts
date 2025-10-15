import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Database Tables
export const submissions = pgTable("submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  country: text("country").notNull(),
  services: jsonb("services").notNull().$type<string[]>(),
  email: text("email"),
  status: text("status").notNull().default("pending"), // pending, processing, completed, failed
  reportUrl: text("report_url"),
  webhookResponse: jsonb("webhook_response"),
  errorMessage: text("error_message"),
  retryCount: text("retry_count").default("0"),
  responseTime: text("response_time"), // in milliseconds
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSubmissionSchema = createInsertSchema(submissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Submission = typeof submissions.$inferSelect;
export type InsertSubmission = z.infer<typeof insertSubmissionSchema>;

// DTCC Service Lines
export const dtccServices = [
  "Clearing & Settlement",
  "Trade Repositories",
  "Data & Analytics",
  "Asset Servicing",
  "Institutional Trade Processing",
  "Risk Management",
  "Regulatory Compliance",
  "Digital Assets & Blockchain"
] as const;

// Countries/Regions for Market Analysis
export const countries = [
  { value: "north-america", label: "North America" },
  { value: "europe", label: "Europe" },
  { value: "asia-pacific", label: "Asia Pacific" },
  { value: "latin-america", label: "Latin America" },
  { value: "middle-east", label: "Middle East" },
  { value: "africa", label: "Africa" },
  { value: "united-states", label: "United States" },
  { value: "united-kingdom", label: "United Kingdom" },
  { value: "germany", label: "Germany" },
  { value: "france", label: "France" },
  { value: "japan", label: "Japan" },
  { value: "china", label: "China" },
  { value: "singapore", label: "Singapore" },
  { value: "hong-kong", label: "Hong Kong" },
  { value: "australia", label: "Australia" },
  { value: "india", label: "India" },
  { value: "brazil", label: "Brazil" },
  { value: "canada", label: "Canada" },
  { value: "switzerland", label: "Switzerland" },
  { value: "south-korea", label: "South Korea" }
] as const;

// Market Report Request Schema
export const marketReportRequestSchema = z.object({
  country: z.string().min(1, "Please select a country or region"),
  services: z.array(z.string()).min(1, "Please select at least one service"),
  email: z.string().email("Please enter a valid email address").optional()
});

export type MarketReportRequest = z.infer<typeof marketReportRequestSchema>;

// Response from webhook submission
export interface WebhookResponse {
  success: boolean;
  message: string;
  reportId?: string;
}

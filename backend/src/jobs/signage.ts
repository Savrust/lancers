/**
 * Every morning: generate Google Slide with today's reservations for FireTV signage.
 */
import "dotenv/config";
import { getDb } from "../db/index.js";

const db = getDb();
const today = new Date().toISOString().slice(0, 10);
const rows = db
  .prepare(
    `SELECT start_at, end_at, guest_company, guest_name FROM reservations 
     WHERE date(start_at) = ? AND status IN ('confirmed', 'paid') ORDER BY start_at`
  )
  .all(today) as any[];

const templateId = process.env.GOOGLE_SLIDES_SIGNAGE_TEMPLATE_ID;
if (!templateId) {
  console.log("[Signage] No GOOGLE_SLIDES_SIGNAGE_TEMPLATE_ID; today's list:", rows);
  process.exit(0);
}

// Stub: use googleapis to create/copy slide and fill placeholders with today's list
// const { google } = await import("googleapis");
// const slides = google.slides("v1");
// Copy template, replace placeholder with table: time | guest
console.log("[Signage] Would update slide with", rows.length, "reservations for", today);
process.exit(0);

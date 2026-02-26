import { writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import PDFDocument from "pdfkit";
import { getDb } from "../db/index.js";

const OUT_DIR = join(process.cwd(), "output", "pdfs");
if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });

export async function generateInvoicePdf(reservationId: string): Promise<string> {
  const db = getDb();
  const r = db.prepare("SELECT * FROM reservations WHERE id = ?").get(reservationId) as any;
  if (!r) throw new Error("Reservation not found");
  const filePath = join(OUT_DIR, `invoice-${reservationId}.pdf`);
  const doc = new PDFDocument({ size: "A4" });
  const stream = require("fs").createWriteStream(filePath);
  doc.pipe(stream);
  doc.fontSize(20).text("請求書", 50, 50);
  doc.fontSize(12).text(`予約ID: ${reservationId}`, 50, 90);
  doc.text(`日時: ${r.start_at} ～ ${r.end_at}`, 50, 110);
  doc.text(`金額: ¥${(r.amount_cents / 100).toLocaleString()}`, 50, 130);
  if (r.discount_percent) doc.text(`（${r.discount_percent}% OFF適用）`, 200, 130);
  doc.text(`お客様: ${r.guest_company || ""} ${r.guest_name || ""}`, 50, 160);
  doc.end();
  await new Promise<void>((resolve, reject) => {
    stream.on("finish", resolve);
    stream.on("error", reject);
  });
  return filePath;
}

export async function generateSignboardPdf(reservationId: string): Promise<string> {
  const db = getDb();
  const r = db.prepare("SELECT * FROM reservations WHERE id = ?").get(reservationId) as any;
  if (!r) throw new Error("Reservation not found");
  const filePath = join(OUT_DIR, `signboard-${reservationId}.pdf`);
  const doc = new PDFDocument({ size: "A4", layout: "landscape" });
  const stream = require("fs").createWriteStream(filePath);
  doc.pipe(stream);
  doc.fontSize(28).text("本日ご予約", 50, 50);
  doc.fontSize(18).text(`${r.start_at} ～ ${r.end_at}`, 50, 100);
  doc.text(r.guest_company || r.guest_name || "ゲスト", 50, 140);
  doc.end();
  await new Promise<void>((resolve, reject) => {
    stream.on("finish", resolve);
    stream.on("error", reject);
  });
  return filePath;
}

export async function generateQuotePdf(inquiryId: string): Promise<string> {
  const db = getDb();
  const i = db.prepare("SELECT * FROM inquiries WHERE id = ?").get(inquiryId) as any;
  if (!i) throw new Error("Inquiry not found");
  const filePath = join(OUT_DIR, `quote-${inquiryId}.pdf`);
  const doc = new PDFDocument({ size: "A4" });
  const stream = require("fs").createWriteStream(filePath);
  doc.pipe(stream);
  doc.fontSize(20).text("御見積書", 50, 50);
  doc.fontSize(12).text(`お名前: ${i.name || ""}`, 50, 90);
  doc.text(`御社名: ${i.company || ""}`, 50, 110);
  doc.text(`希望日時: ${i.desired_date || ""} ${i.desired_time || ""}`, 50, 130);
  doc.text("お見積もり内容: 会議室レンタル（要確認）", 50, 160);
  doc.end();
  await new Promise<void>((resolve, reject) => {
    stream.on("finish", resolve);
    stream.on("error", reject);
  });
  return filePath;
}

export async function generateReceiptPdf(reservationId: string): Promise<string> {
  const db = getDb();
  const r = db.prepare("SELECT * FROM reservations WHERE id = ?").get(reservationId) as any;
  if (!r) throw new Error("Reservation not found");
  const filePath = join(OUT_DIR, `receipt-${reservationId}.pdf`);
  const doc = new PDFDocument({ size: "A4" });
  const stream = require("fs").createWriteStream(filePath);
  doc.pipe(stream);
  doc.fontSize(20).text("領収書", 50, 50);
  doc.fontSize(12).text(`予約ID: ${reservationId}`, 50, 90);
  doc.text(`日時: ${r.start_at} ～ ${r.end_at}`, 50, 110);
  doc.text(`金額: ¥${(r.amount_cents / 100).toLocaleString()}`, 50, 130);
  doc.text(`発行日: ${new Date().toISOString().slice(0, 10)}`, 50, 160);
  doc.end();
  await new Promise<void>((resolve, reject) => {
    stream.on("finish", resolve);
    stream.on("error", reject);
  });
  return filePath;
}

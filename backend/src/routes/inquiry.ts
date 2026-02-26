import { Router } from "express";
import { z } from "zod";
import { randomUUID } from "crypto";
import { getDb } from "../db/index.js";
import { generateQuotePdf } from "../services/pdf.js";
import { addTentativeInquiryEvent } from "../services/google-calendar.js";
import { sendEmail } from "../services/email.js";

export const inquiryRouter = Router();

const createInquirySchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  company: z.string().optional(),
  desired_date: z.string().optional(),
  desired_time: z.string().optional(),
  message: z.string().optional(),
});

inquiryRouter.post("/", async (req, res) => {
  const parsed = createInquirySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const id = randomUUID();
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO inquiries (id, name, email, company, desired_date, desired_time, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    parsed.data.name,
    parsed.data.email,
    parsed.data.company ?? null,
    parsed.data.desired_date ?? null,
    parsed.data.desired_time ?? null,
    parsed.data.message ?? null,
    now
  );
  const start = parsed.data.desired_date && parsed.data.desired_time
    ? `${parsed.data.desired_date}T${parsed.data.desired_time}:00+09:00`
    : new Date().toISOString();
  const end = new Date(new Date(start).getTime() + 60 * 60 * 1000).toISOString();
  const eventId = await addTentativeInquiryEvent({
    summary: `${parsed.data.company || parsed.data.name} 見積依頼`,
    start,
    end,
    description: `メール: ${parsed.data.email}\n${parsed.data.message || ""}`,
  });
  if (eventId) {
    db.prepare("UPDATE inquiries SET calendar_event_id = ? WHERE id = ?").run(eventId, id);
  }
  const pdfPath = await generateQuotePdf(id);
  await sendEmail(parsed.data.email, "御見積書のご送付", "お問い合わせありがとうございます。御見積書を添付いたします。", [pdfPath]);
  db.prepare("UPDATE inquiries SET pdf_sent_at = ? WHERE id = ?").run(now, id);
  return res.status(201).json({ id, message: "Quote sent and calendar updated." });
});

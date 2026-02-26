import { getDb } from "../db/index.js";
import { generateInvoicePdf, generateSignboardPdf } from "./pdf.js";
import { addCalendarEvent } from "./google-calendar.js";
import { sendEmail } from "./email.js";
import Stripe from "stripe";

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

export async function sendInvoiceAndPaymentLinks(reservationId: string): Promise<void> {
  const db = getDb();
  const r = db.prepare("SELECT * FROM reservations WHERE id = ?").get(reservationId) as any;
  if (!r) return;
  const email = r.guest_email || (r.member_id ? (db.prepare("SELECT email FROM members WHERE id = ?").get(r.member_id) as any)?.email : null);
  if (!email) return;

  const invoicePath = await generateInvoicePdf(reservationId);
  const signboardPath = await generateSignboardPdf(reservationId);
  const paymentType = r.payment_type;

  await addCalendarEvent({
    title: `会議室予約 ${r.guest_company || r.guest_name || "ゲスト"}`,
    start: r.start_at,
    end: r.end_at,
    description: `予約ID: ${reservationId}\n${r.notes || ""}`,
  });

  if (paymentType === "card" && stripe && r.amount_cents > 0) {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [{ price_data: { currency: "jpy", unit_amount: r.amount_cents, product_data: { name: "会議室利用料" } }, quantity: 1 }],
      mode: "payment",
      success_url: `${process.env.FRONTEND_ORIGIN}/booking/success?rid=${reservationId}`,
      cancel_url: `${process.env.FRONTEND_ORIGIN}/booking`,
      metadata: { reservation_id: reservationId },
    });
    db.prepare("UPDATE reservations SET stripe_payment_id = ?, stripe_invoice_url = ?, invoice_sent_at = datetime('now') WHERE id = ?").run(
      session.id,
      session.url,
      reservationId
    );
    await sendEmail(email, "ご予約・お支払いのご案内", `請求書・看板PDFを添付しました。お支払いは以下のURLから: ${session.url}`, [invoicePath, signboardPath]);
    return;
  }

  if (paymentType === "bank") {
    const bankInfo = "振込先: XXX銀行 YYY支店 普通 1234567 カ）サンプル";
    db.prepare("UPDATE reservations SET bank_transfer_reference = ?, invoice_sent_at = datetime('now') WHERE id = ?").run(bankInfo, reservationId);
    await sendEmail(email, "ご予約・お振込のご案内", `請求書・看板PDFを添付しました。\n\n${bankInfo}`, [invoicePath, signboardPath]);
    return;
  }

  if (paymentType === "post") {
    db.prepare("UPDATE reservations SET invoice_sent_at = datetime('now') WHERE id = ?").run(reservationId);
    const keyCode = generateKeyCode();
    const keyExpires = r.end_at;
    db.prepare("UPDATE reservations SET key_code = ?, key_issued_at = datetime('now'), key_expires_at = ?, status = ? WHERE id = ?").run(
      keyCode,
      keyExpires,
      "confirmed",
      reservationId
    );
    await sendEmail(email, "ご予約・入室案内", `請求書・看板PDF・入室案内を送付します。カギ番号: ${keyCode}（有効期限: ${keyExpires}）`, [invoicePath, signboardPath]);
    return;
  }

  if (paymentType === "free") {
    db.prepare("UPDATE reservations SET invoice_sent_at = datetime('now') WHERE id = ?").run(reservationId);
    await sendEmail(email, "ご予約完了（無料）", "ご予約を承りました。", [invoicePath, signboardPath]);
  }
}

function generateKeyCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

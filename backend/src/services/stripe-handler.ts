import Stripe from "stripe";
import { getDb } from "../db/index.js";
import { markPaidAndSendAccess } from "./reservation.js";
import { generateReceiptPdf } from "./pdf.js";
import { sendEmail } from "./email.js";

export async function onStripePaymentComplete(event: Stripe.Event): Promise<void> {
  let reservationId: string | null = null;
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    reservationId = session.metadata?.reservation_id ?? null;
  }
  if (event.type === "invoice.paid") {
    const invoice = event.data.object as Stripe.Invoice;
    reservationId = invoice.metadata?.reservation_id ?? null;
  }
  if (!reservationId) return;
  const db = getDb();
  const r = db.prepare("SELECT * FROM reservations WHERE id = ?").get(reservationId) as any;
  if (!r || r.status === "confirmed") return;
  const receiptPath = await generateReceiptPdf(reservationId);
  const email = r.guest_email || (r.member_id ? (db.prepare("SELECT email FROM members WHERE id = ?").get(r.member_id) as any)?.email : null);
  if (email) {
    await sendEmail(email, "ご入金確認・領収書", "領収書を添付しました。入室案内は別途お送りします。", [receiptPath]);
  }
  markPaidAndSendAccess(reservationId);
}

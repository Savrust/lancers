import { randomUUID } from "crypto";
import { getDb } from "../db/index.js";
import { getDynamicPrice } from "./pricing.js";
import { sendInvoiceAndPaymentLinks } from "./payment-flows.js";
import { notifyOfflineBooking } from "./offline-webhook.js";
import type { PaymentType } from "../types.js";

const BASE_PRICE_CENTS = 5000;

interface CreateReservationInput {
  member_id: string | null;
  room_id: string;
  start_at: string;
  end_at: string;
  payment_type: PaymentType;
  guest_name?: string;
  guest_email?: string;
  guest_company?: string;
  guest_phone?: string;
  guest_address?: string;
  notes?: string;
}

export function createReservation(input: CreateReservationInput) {
  const db = getDb();
  const { amount_cents, discount_percent, can_book } = getDynamicPrice(
    input.start_at,
    input.end_at,
    BASE_PRICE_CENTS
  );
  if (!can_book) throw new Error("Booking not allowed within 15 hours of start.");
  const id = randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO reservations (
      id, member_id, room_id, start_at, end_at, payment_type, status, amount_cents, discount_percent, created_at, updated_at,
      guest_name, guest_email, guest_company, guest_phone, guest_address, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.member_id ?? null,
    input.room_id,
    input.start_at,
    input.end_at,
    input.payment_type,
    "pending",
    amount_cents,
    discount_percent,
    now,
    now,
    input.guest_name ?? null,
    input.guest_email ?? null,
    input.guest_company ?? null,
    input.guest_phone ?? null,
    input.guest_address ?? null,
    input.notes ?? null
  );
  const row = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as any;
  // Run payment flow (async in real app; here we trigger and return)
  sendInvoiceAndPaymentLinks(id).catch((e) => console.error("Payment flow error:", e));
  if (input.payment_type === "free") {
    db.prepare("UPDATE reservations SET status = ? WHERE id = ?").run("confirmed", id);
    notifyOfflineBooking(id).catch((e) => console.error("Offline webhook error:", e));
  }
  return row;
}

export function getReservation(id: string) {
  const db = getDb();
  return db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
}

export function markPaidAndSendAccess(reservationId: string) {
  const db = getDb();
  const r = db.prepare("SELECT * FROM reservations WHERE id = ?").get(reservationId) as any;
  if (!r || r.status === "confirmed") return;
  db.prepare("UPDATE reservations SET status = ?, receipt_sent_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run("confirmed", reservationId);
  // Issue key and send access email (see sesame service)
  const { issueSesameKeyAndSendAccess } = require("./sesame.js");
  issueSesameKeyAndSendAccess(reservationId).catch((e: Error) => console.error("Sesame/key send error:", e));
}

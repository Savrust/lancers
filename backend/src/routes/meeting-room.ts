import { Router } from "express";
import { z } from "zod";
import { getDb } from "../db/index.js";
import { createReservation } from "../services/reservation.js";
import { getDynamicPrice } from "../services/pricing.js";
import { authOptional } from "../middleware/auth.js";

export const meetingRoomRouter = Router();

const createReservationSchema = z.object({
  room_id: z.string().default("default"),
  start_at: z.string().datetime(),
  end_at: z.string().datetime(),
  payment_type: z.enum(["card", "bank", "post", "free"]),
  guest_name: z.string().min(1).optional(),
  guest_email: z.string().email().optional(),
  guest_company: z.string().optional(),
  guest_phone: z.string().optional(),
  guest_address: z.string().optional(),
  notes: z.string().optional(),
});

meetingRoomRouter.post("/reservations", authOptional, (req, res) => {
  const parsed = createReservationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const memberId = (req as any).memberId ?? null;
  try {
    const reservation = createReservation({ ...parsed.data, member_id: memberId });
    return res.status(201).json(reservation);
  } catch (e: any) {
    return res.status(400).json({ error: e.message });
  }
});

meetingRoomRouter.get("/reservations", (req, res) => {
  const db = getDb();
  const start = req.query.start as string | undefined;
  const end = req.query.end as string | undefined;
  let sql = "SELECT * FROM reservations WHERE status NOT IN ('cancelled')";
  const params: string[] = [];
  if (start) {
    params.push(start);
    sql += " AND start_at >= ?";
  }
  if (end) {
    params.push(end);
    sql += " AND end_at <= ?";
  }
  sql += " ORDER BY start_at";
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

meetingRoomRouter.get("/price", (req, res) => {
  const startAt = req.query.start_at as string;
  const endAt = req.query.end_at as string;
  const baseCents = Number(req.query.base_cents) || 5000;
  if (!startAt || !endAt) {
    return res.status(400).json({ error: "start_at and end_at required" });
  }
  const { amount_cents, discount_percent, can_book } = getDynamicPrice(startAt, endAt, baseCents);
  return res.json({ amount_cents, discount_percent, can_book });
});

meetingRoomRouter.get("/slots", (req, res) => {
  const date = req.query.date as string;
  if (!date) return res.status(400).json({ error: "date required" });
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT start_at, end_at FROM reservations 
       WHERE date(start_at) = ? AND status NOT IN ('cancelled')`
    )
    .all(date) as { start_at: string; end_at: string }[];
  res.json(rows);
});

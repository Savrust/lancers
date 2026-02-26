import { Router } from "express";
import { z } from "zod";
import { getDb } from "../db/index.js";
import { authRequired } from "../middleware/auth.js";

export const membersRouter = Router();

const updateProfileSchema = z.object({
  company_name: z.string().optional(),
  address: z.string().optional(),
  postal_code: z.string().optional(),
  phone: z.string().optional(),
});

membersRouter.get("/me", authRequired, (req, res) => {
  const memberId = (req as any).memberId;
  const db = getDb();
  const row = db.prepare("SELECT id, email, company_name, address, postal_code, phone FROM members WHERE id = ?").get(memberId) as any;
  if (!row) return res.status(404).json({ error: "Member not found" });
  res.json(row);
});

membersRouter.patch("/me", authRequired, (req, res) => {
  const memberId = (req as any).memberId;
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const db = getDb();
  const fields = Object.keys(parsed.data).filter((k) => (parsed.data as any)[k] !== undefined);
  if (fields.length === 0) return res.json({ updated: false });
  const setClause = fields.map((f) => `${f} = ?`).join(", ");
  const values = fields.map((f) => (parsed.data as any)[f]);
  db.prepare(`UPDATE members SET ${setClause}, updated_at = datetime('now') WHERE id = ?`).run(...values, memberId);
  const row = db.prepare("SELECT id, email, company_name, address, postal_code, phone FROM members WHERE id = ?").get(memberId);
  res.json(row);
});

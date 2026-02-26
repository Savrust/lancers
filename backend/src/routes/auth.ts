import { Router } from "express";
import { z } from "zod";
import { getDb } from "../db/index.js";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().optional(),
});

authRouter.post("/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const db = getDb();
  const row = db.prepare("SELECT id FROM members WHERE email = ?").get(parsed.data.email) as { id: string } | undefined;
  if (!row) {
    return res.status(401).json({ error: "会員が見つかりません" });
  }
  // Demo: no password check; in production use bcrypt and verify password
  return res.json({ token: row.id });
});

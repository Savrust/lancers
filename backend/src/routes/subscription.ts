import { Router } from "express";
import { getDb } from "../db/index.js";

export const subscriptionRouter = Router();

subscriptionRouter.get("/plans", (_req, res) => {
  const db = getDb();
  const rows = db.prepare("SELECT id, name, slug, access_hours, description, price_cents FROM subscription_plans ORDER BY price_cents ASC NULLS LAST").all();
  res.json(rows);
});

subscriptionRouter.get("/plans/:slug", (req, res) => {
  const db = getDb();
  const row = db.prepare("SELECT * FROM subscription_plans WHERE slug = ?").get(req.params.slug);
  if (!row) return res.status(404).json({ error: "Plan not found" });
  res.json(row);
});

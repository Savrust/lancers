import { Request, Response, NextFunction } from "express";
import { getDb } from "../db/index.js";

// Simple bearer token = member id (replace with JWT in production)
export function authOptional(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    const token = auth.slice(7);
    const db = getDb();
    const row = db.prepare("SELECT id FROM members WHERE id = ?").get(token);
    if (row) (req as any).memberId = (row as any).id;
  }
  next();
}

export function authRequired(req: Request, res: Response, next: NextFunction) {
  if (!(req as any).memberId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

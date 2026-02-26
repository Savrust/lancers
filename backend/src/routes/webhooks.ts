import { Router, Request, Response } from "express";
import Stripe from "stripe";
import { onStripePaymentComplete } from "../services/stripe-handler.js";
import { notifyOfflineBooking } from "../services/offline-webhook.js";

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

export const stripeWebhookRouter = Router();
stripeWebhookRouter.post("/", (req: Request, res: Response) => {
  const sig = req.headers["stripe-signature"];
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !sig || !stripe) {
    return res.status(400).send("Missing signature or secret");
  }
  const rawBody = Buffer.isBuffer((req as any).body) ? (req as any).body : Buffer.from("");
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig as string, secret);
  } catch (e: any) {
    return res.status(400).send(`Webhook Error: ${e.message}`);
  }
  if (event.type === "checkout.session.completed" || event.type === "invoice.paid") {
    onStripePaymentComplete(event).catch((err) => console.error("Stripe handler error:", err));
  }
  res.sendStatus(200);
});

export const webhooksRouter = Router();

// Called when a 0-yen (free) booking is completed — notify external server
webhooksRouter.post("/offline-booking", (req: Request, res: Response) => {
  const { reservation_id } = req.body;
  if (!reservation_id) return res.status(400).json({ error: "reservation_id required" });
  notifyOfflineBooking(reservation_id)
    .then(() => res.json({ ok: true }))
    .catch((e) => res.status(502).json({ error: e.message }));
});

// Wix / GAS: when subscription payment completed → Akerun key issue or schedule update
webhooksRouter.post("/wix-subscription", async (req: Request, res: Response) => {
  const body = req.body as { type?: string; member_id?: string; plan_id?: string; valid_from?: string; valid_until?: string };
  if (body.type === "payment_completed" && body.member_id && body.plan_id) {
    const { createAkerunKey } = await import("../services/akerun.js");
    const { getDb } = await import("../db/index.js");
    const db = getDb();
    const plan = db.prepare("SELECT slug FROM subscription_plans WHERE id = ?").get(body.plan_id) as { slug: string } | undefined;
    if (plan) {
      await createAkerunKey(body.member_id, plan.slug, body.valid_from || new Date().toISOString(), body.valid_until || "");
      db.prepare("UPDATE subscription_members SET status = 'active', valid_from = ?, valid_until = ?, updated_at = datetime('now') WHERE id = ?")
        .run(body.valid_from || null, body.valid_until || null, body.member_id);
    }
  }
  if (body.type === "plan_changed") {
    // GAS updates Akerun schedule; optionally notify LINE/Slack for strap exchange
    console.log("[Wix] Plan change:', body.member_id, body.plan_id");
  }
  if (body.type === "cancelled") {
    const { revokeAkerunKey } = await import("../services/akerun.js");
    const { getDb } = await import("../db/index.js");
    const db = getDb();
    const m = db.prepare("SELECT akerun_key_id FROM subscription_members WHERE id = ?").get((body as any).member_id) as { akerun_key_id: string } | undefined;
    if (m?.akerun_key_id) await revokeAkerunKey(m.akerun_key_id);
    db.prepare("UPDATE subscription_members SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?").run((body as any).member_id);
  }
  res.json({ ok: true });
});

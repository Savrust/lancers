import "dotenv/config";
import express from "express";
import cors from "cors";
import { meetingRoomRouter } from "./routes/meeting-room.js";
import { subscriptionRouter } from "./routes/subscription.js";
import { inquiryRouter } from "./routes/inquiry.js";
import { webhooksRouter, stripeWebhookRouter } from "./routes/webhooks.js";
import { authRouter } from "./routes/auth.js";
import { membersRouter } from "./routes/members.js";
import { initScheduledJobs } from "./jobs/scheduler.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "*" }));
app.use(express.json());

app.use("/api/meeting-room", meetingRoomRouter);
app.use("/api/subscription", subscriptionRouter);
app.use("/api/inquiries", inquiryRouter);
app.use("/api/auth", authRouter);
app.use("/api/members", membersRouter);
app.use("/webhook/stripe", express.raw({ type: "application/json" }), stripeWebhookRouter);
app.use("/webhook", webhooksRouter);

app.get("/health", (_req, res) => res.json({ ok: true }));

initScheduledJobs();

app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});

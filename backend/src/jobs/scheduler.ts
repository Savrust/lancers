import cron from "node-cron";

export function initScheduledJobs() {
  // Reminder: 24h before — run every hour
  cron.schedule("0 * * * *", () => {
    import("./remind.js").catch((e) => console.error("Remind job error:", e));
  });
  // Morning check: 7:00 JST
  cron.schedule("0 22 * * *", () => {
    import("./morning-check.js").catch((e) => console.error("Morning check error:", e));
  });
  // Signage: 6:00 JST
  cron.schedule("0 21 * * *", () => {
    import("./signage.js").catch((e) => console.error("Signage error:", e));
  });
}

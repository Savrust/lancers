/**
 * Every morning: check today's reservations; ensure keys issued, retry + notify admin if not.
 */
import "dotenv/config";
import { getDb } from "../db/index.js";
import { issueSesameKeyAndSendAccess } from "../services/sesame.js";
import { sendEmail } from "../services/email.js";

async function run() {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const rows = db
    .prepare(
      `SELECT * FROM reservations 
       WHERE date(start_at) = ? AND status = 'confirmed'`
    )
    .all(today) as any[];

  const missing: any[] = [];
  for (const r of rows) {
    if (!r.key_code || !r.key_issued_at) {
      missing.push(r);
      try {
        await issueSesameKeyAndSendAccess(r.id);
      } catch (e) {
        console.error("Retry key issue failed:", r.id, e);
      }
    }
  }

  const stillMissing = db
    .prepare(
      `SELECT id, start_at, guest_email FROM reservations 
       WHERE date(start_at) = ? AND status = 'confirmed' AND (key_code IS NULL OR key_issued_at IS NULL)`
    )
    .all(today) as any[];

  if (stillMissing.length > 0 && process.env.ADMIN_EMAIL) {
    await sendEmail(
      process.env.ADMIN_EMAIL,
      "【要確認】本日予約のカギ未発行",
      `以下の予約でカギ発行が未完了です:\n${stillMissing.map((r) => `${r.id} ${r.start_at} ${r.guest_email}`).join("\n")}`,
      []
    );
  }

  console.log("Morning check: total", rows.length, "missing keys", stillMissing.length);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});

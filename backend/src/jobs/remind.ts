/**
 * Run daily: send key code reminder 24h before reservation start.
 */
import "dotenv/config";
import { getDb } from "../db/index.js";
import { sendEmail } from "../services/email.js";

async function run() {
  const db = getDb();
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const start = in24h.toISOString().slice(0, 13);
  const end = new Date(in24h.getTime() + 60 * 60 * 1000).toISOString().slice(0, 13);

  const rows = db
    .prepare(
      `SELECT * FROM reservations 
       WHERE status = 'confirmed' AND reminder_sent_at IS NULL 
       AND start_at >= ? AND start_at < ?`
    )
    .all(start, end) as any[];

  for (const r of rows) {
    const email = r.guest_email || (db.prepare("SELECT email FROM members WHERE id = ?").get(r.member_id) as any)?.email;
    if (email && r.key_code) {
      await sendEmail(
        email,
        "【リマインド】明日のご予約・カギ番号",
        `予約ID: ${r.id}\n日時: ${r.start_at} ～ ${r.end_at}\nカギ番号: ${r.key_code}`,
        []
      );
      db.prepare("UPDATE reservations SET reminder_sent_at = datetime('now') WHERE id = ?").run(r.id);
    }
  }
  console.log("Reminder sent for", rows.length, "reservations");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});

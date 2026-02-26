import { initDb, getDb } from "./index.js";

initDb();
const db = getDb();
const plans = [
  { id: "plan_trial", name: "お試し", slug: "trial", access_hours: "予約時間から60分", description: "初回限定、URLキー発行", price_cents: null, wix_plan_id: null },
  { id: "plan_a", name: "A", slug: "a", access_hours: "平日09:00〜17:00", description: "アプリ鍵（カード登録）", price_cents: 15000, wix_plan_id: null },
  { id: "plan_b", name: "B", slug: "b", access_hours: "平日17〜21、土日祝10〜17", description: "アプリ鍵（カード登録）", price_cents: 20000, wix_plan_id: null },
  { id: "plan_z", name: "Z", slug: "z", access_hours: "全日07:00〜23:00", description: "アプリ鍵（カード登録）", price_cents: 35000, wix_plan_id: null },
];
for (const p of plans) {
  db.prepare(
    "INSERT OR IGNORE INTO subscription_plans (id, name, slug, access_hours, description, price_cents, wix_plan_id) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(p.id, p.name, p.slug, p.access_hours, p.description, p.price_cents, p.wix_plan_id);
}
const demoMemberId = "demo-member-1";
db.prepare(
  "INSERT OR IGNORE INTO members (id, email, company_name, address, postal_code, phone) VALUES (?, ?, ?, ?, ?, ?)"
).run(demoMemberId, "demo@example.com", "株式会社デモ", "東京都渋谷区xxx 1-2-3", "150-0000", "03-1234-5678");
console.log("Database migrated, plans and demo member (demo@example.com) seeded.");

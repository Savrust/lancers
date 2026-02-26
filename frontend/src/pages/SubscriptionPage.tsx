import { useState, useEffect } from "react";
import { getPlans, type SubscriptionPlan } from "../api";

export function SubscriptionPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPlans().then(setPlans).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="container">読み込み中...</div>;

  return (
    <div className="container">
      <h1>サブスクプラン</h1>
      <h2>Wix Booking/Membersで申し込み → 身分証確認 → 決済案内 → 決済完了でAkerunカギ自動発行</h2>
      <div style={{ display: "grid", gap: "1rem", marginTop: "1rem" }}>
        {plans.map((p) => (
          <div key={p.id} className="card">
            <h2>{p.name}</h2>
            <p>{p.access_hours}</p>
            <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>{p.description}</p>
            <p className="price-tag">
              {p.price_cents != null ? `¥${(p.price_cents / 100).toLocaleString()}/月` : "お試し（初回限定）"}
            </p>
            <p style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
              プラン変更・退会はWixで管理。GASがAkerunスケジュール更新・権限剥奪を自動実行。日割り課金対応（アップグレード即時、ダウングレードは次回更新日適用）。
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

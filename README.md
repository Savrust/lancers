# Lancers — 無人レンタル会議室 & サブスク管理

会議室の予約・決済フローとサブスクリプション（Wix/Akerun連携）を扱うプロジェクトです。

## 構成

- **backend** … Node.js + Express + SQLite（TypeScript）
- **frontend** … React + Vite + TypeScript

---

## 1. 無人レンタル会議室

### フロントエンド

- **0円予約完了時**  
  オフライン決済として Webhook で外部サーバーへ通知（`WEBHOOK_OFFLINE_PAYMENT_URL` に POST）。
- **会員ログイン時**  
  会社名・住所など登録済み情報を予約フォームに自動セット（`/api/members/me` → フォーム初期値）。
- **簡易フォーム**  
  見積依頼送信で見積書 PDF を自動返信し、Google カレンダーに「仮問い合わせ」として登録（`/api/inquiries`）。

### バックエンド

- **支払い別アクション**
  - **事前カード決済**  
    予約直後に請求書＋Stripe 決済 URL＋看板 PDF 送信。決済完了 Webhook で領収書＋入室案内（カギ番号）送信。
  - **事前銀行振込**  
    予約直後に請求書＋振込先案内＋看板 PDF 送信。入金確認後に領収書＋入室案内送信（手動 or 別フローで `markPaidAndSendAccess` 呼び出し）。
  - **事後決済**  
    予約直後に請求書＋看板 PDF＋入室案内送信。利用後に入金確認で領収書送信。
- **運用自動化**
  - **Google カレンダー連携** … 予約日時・説明を自動入力（`.env` の `GOOGLE_CALENDAR_ID` 等を設定）。
  - **サイネージ** … 毎朝、当日予約一覧で Google スライド生成（`GOOGLE_SLIDES_SIGNAGE_TEMPLATE_ID`、FireTV 用）。
  - **リマインド** … 利用 24 時間前にカギ番号を自動送信（cron `job/remind.ts`）。
  - **Sesame API** … 予約時間に合わせて時間制限付き暗証番号を自動発行・失効。
  - **毎朝モーニングチェック** … 当日予約のカギ発行状況を再確認、未完了は自動リトライ＋管理者通知（`ADMIN_EMAIL`）。
  - **動的価格**  
    - 72 時間前: 25% OFF  
    - 36 時間前: 50% OFF  
    - 15 時間前以降: 予約不可  

---

## 2. サブスク管理

### プラン（シードデータ）

| プラン | 入室可能時間 | 備考 |
|--------|--------------|------|
| お試し | 予約時間から 60 分 | 初回限定、URL キー発行 |
| A | 平日 09:00〜17:00 | アプリ鍵（カード登録） |
| B | 平日 17〜21、土日祝 10〜17 | アプリ鍵（カード登録） |
| Z | 全日 07:00〜23:00 | アプリ鍵（カード登録） |

### フロー

1. **新規入会・お試し**  
   Wix Booking/Members で申し込み＋身分証提出（決済なし）→ GAS 通知でスタッフに身分証確認指示 → スタッフ承認後に決済案内メール自動送信 → 決済完了検知（Webhook）で Akerun カギ自動発行（`/webhook/wix-subscription` の `payment_completed`）。
2. **プラン変更・退会**  
   変更: Wix 決済完了と同時に GAS が Akerun スケジュールを更新（本リポでは Webhook で `plan_changed` 受信を想定）。  
   退会: Wix 有効期限終了時に GAS が権限を自動剥奪（`/webhook/wix-subscription` の `cancelled` で Akerun キー削除）。  
   通知: プラン変更時は LINE/Slack でストラップ交換指示（環境変数 `LINE_NOTIFY_TOKEN` / `SLACK_WEBHOOK_URL` を設定して実装可能）。  
   日割り課金: アップグレードは即時、ダウングレードは次回更新日適用（Wix/決済側で管理）。

---

## セットアップ

### バックエンド

```bash
cd backend
cp .env.example .env
# .env を編集（Stripe / Google / Sesame / Akerun 等）
npm install
npm run db:migrate
npm run dev
```

- 起動: `http://localhost:4000`
- デモ会員: `demo@example.com`（パスワード任意でログイン可）

### フロントエンド

```bash
cd frontend
npm install
npm run dev
```

- 起動: `http://localhost:5173`（API は 4000 にプロキシ）

### 定期ジョブ（オプション）

- リマインド: `npm run job:remind`（毎時想定）
- モーニングチェック: `npm run job:morning`
- サイネージ: `npm run job:signage`

本番では `backend/src/jobs/scheduler.ts` の cron をサーバー時間に合わせて調整してください。

---

## 主な API

| メソッド | パス | 説明 |
|----------|------|------|
| POST | `/api/meeting-room/reservations` | 会議室予約作成 |
| GET | `/api/meeting-room/price?start_at=&end_at=` | 動的価格取得 |
| GET | `/api/meeting-room/slots?date=` | 指定日の予約枠 |
| POST | `/api/inquiries` | 見積依頼（PDF＋カレンダー仮登録） |
| GET | `/api/subscription/plans` | サブスクプラン一覧 |
| GET | `/api/members/me` | 会員情報（要 Authorization） |
| PATCH | `/api/members/me` | 会員情報更新 |
| POST | `/api/auth/login` | ログイン（email → token） |
| POST | `/webhook/stripe` | Stripe Webhook（raw body） |
| POST | `/webhook/offline-booking` | 0 円予約完了 → 外部通知 |
| POST | `/webhook/wix-subscription` | Wix/GAS 用（payment_completed / plan_changed / cancelled） |

---

## 環境変数（抜粋）

- `PORT`, `DATABASE_URL`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `WEBHOOK_OFFLINE_PAYMENT_URL` … 0 円予約完了時の通知先
- `GOOGLE_CALENDAR_ID`, `GOOGLE_SLIDES_SIGNAGE_TEMPLATE_ID`（と OAuth/サービスアカウント）
- `SESAME_API_KEY`, `SESAME_DEVICE_ID`
- `AKERUN_API_KEY`, `AKERUN_BASE_URL`
- `FRONTEND_ORIGIN`, `ADMIN_EMAIL`

詳細は `backend/.env.example` を参照してください。

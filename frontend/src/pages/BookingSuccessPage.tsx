import { useSearchParams, Link } from "react-router-dom";

export function BookingSuccessPage() {
  const [params] = useSearchParams();
  const rid = params.get("rid");

  return (
    <div className="container">
      <div className="card">
        <h1>予約を受け付けました</h1>
        {rid && <p>予約ID: <code>{rid}</code></p>}
        <p>請求書・看板PDFをメールでお送りしました。カード決済の場合はリンクからお支払いください。入金確認後に領収書・入室案内（カギ番号）をお送りします。</p>
        <Link to="/">トップへ</Link>
      </div>
    </div>
  );
}

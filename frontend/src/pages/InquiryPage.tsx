import { useState } from "react";
import { createInquiry, type InquiryBody } from "../api";

export function InquiryPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [desiredDate, setDesiredDate] = useState("");
  const [desiredTime, setDesiredTime] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const body: InquiryBody = { name, email, company: company || undefined, desired_date: desiredDate || undefined, desired_time: desiredTime || undefined, message: message || undefined };
      await createInquiry(body);
      setDone(true);
    } catch (err: any) {
      setError(err.message || "送信に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="container">
        <div className="card">
          <h1>送信完了</h1>
          <p>見積書PDFをメールでお送りしました。Googleカレンダーに「仮問い合わせ」として登録済みです。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>簡易フォーム（見積依頼）</h1>
      <h2>送信後、見積書PDFを自動返信し、カレンダーに仮問い合わせとして登録します</h2>
      {error && <div className="alert error">{error}</div>}
      <form onSubmit={handleSubmit} className="card">
        <div className="form-group">
          <label>お名前 *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>メール *</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>会社名</label>
          <input value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <div className="form-group">
          <label>希望日</label>
          <input type="date" value={desiredDate} onChange={(e) => setDesiredDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label>希望時間</label>
          <input type="time" value={desiredTime} onChange={(e) => setDesiredTime(e.target.value)} />
        </div>
        <div className="form-group">
          <label>ご用件</label>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
        </div>
        <button type="submit" disabled={loading}>{loading ? "送信中..." : "見積依頼を送信"}</button>
      </form>
    </div>
  );
}

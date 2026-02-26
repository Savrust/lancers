import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getMe, getPrice, createReservation, type Member, type CreateReservationBody } from "../api";

const BASE_CENTS = 5000;

export function BookingPage() {
  const navigate = useNavigate();
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [paymentType, setPaymentType] = useState<CreateReservationBody["payment_type"]>("card");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestCompany, setGuestCompany] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestAddress, setGuestAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [price, setPrice] = useState<{ amount_cents: number; discount_percent: number; can_book: boolean } | null>(null);

  useEffect(() => {
    getMe().then((m) => {
      setMember(m ?? null);
      if (m) {
        setGuestCompany(m.company_name ?? "");
        setGuestAddress(m.address ?? "");
        setGuestPhone(m.phone ?? "");
        setGuestEmail(m.email);
      }
      setLoading(false);
    });
  }, []);

  const startAt = startDate && startTime ? `${startDate}T${startTime}:00+09:00` : "";
  const endAt = startDate && endTime ? `${startDate}T${endTime}:00+09:00` : "";

  useEffect(() => {
    if (!startAt || !endAt) {
      setPrice(null);
      return;
    }
    getPrice(startAt, endAt, BASE_CENTS).then(setPrice).catch(() => setPrice(null));
  }, [startAt, endAt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!startAt || !endAt) {
      setError("日時を入力してください");
      return;
    }
    if (price && !price.can_book) {
      setError("開始15時間前以降の予約はできません");
      return;
    }
    const isFree = paymentType === "free" || (price && price.amount_cents === 0);
    const body: CreateReservationBody = {
      room_id: "default",
      start_at: startAt,
      end_at: endAt,
      payment_type: paymentType,
      guest_name: guestName || undefined,
      guest_email: guestEmail || undefined,
      guest_company: guestCompany || undefined,
      guest_phone: guestPhone || undefined,
      guest_address: guestAddress || undefined,
      notes: notes || undefined,
    };
    setSubmitLoading(true);
    try {
      const res = await createReservation(body);
      setSuccess("予約を承りました。");
      if (res.stripe_invoice_url) {
        window.location.href = res.stripe_invoice_url;
        return;
      }
      if (isFree) {
        setSuccess("0円予約完了。メールをご確認ください。外部サーバーへ通知しました。");
      }
      navigate("/booking/success?rid=" + res.id);
    } catch (err: any) {
      setError(err.message || "予約に失敗しました");
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) return <div className="container">読み込み中...</div>;

  return (
    <div className="container">
      <h1>会議室予約</h1>
      <h2>会員でログイン済みのため、会社名・住所等をフォームに自動セットしています</h2>
      {member && (
        <div className="card" style={{ marginBottom: "1rem", background: "var(--border)" }}>
          ログイン中: {member.email}
        </div>
      )}
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <form onSubmit={handleSubmit} className="card">
        <div className="form-group">
          <label>予約日</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label>開始時刻</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label>終了時刻</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
          />
        </div>
        {price && (
          <div className="form-group">
            <span className="price-tag">
              ¥{(price.amount_cents / 100).toLocaleString()}
              {price.discount_percent > 0 && <small> （{price.discount_percent}% OFF）</small>}
            </span>
            {!price.can_book && <div className="alert error">開始15時間前以降は予約不可です</div>}
          </div>
        )}
        <div className="form-group">
          <label>支払い方法</label>
          <select
            value={paymentType}
            onChange={(e) => setPaymentType(e.target.value as CreateReservationBody["payment_type"])}
          >
            <option value="card">事前カード決済</option>
            <option value="bank">事前銀行振込</option>
            <option value="post">事後決済</option>
            <option value="free">0円（オフライン決済・Webhook通知）</option>
          </select>
        </div>
        <div className="form-group">
          <label>お名前</label>
          <input value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="ゲスト名" />
        </div>
        <div className="form-group">
          <label>メール</label>
          <input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>会社名</label>
          <input value={guestCompany} onChange={(e) => setGuestCompany(e.target.value)} />
        </div>
        <div className="form-group">
          <label>電話番号</label>
          <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} />
        </div>
        <div className="form-group">
          <label>住所</label>
          <input value={guestAddress} onChange={(e) => setGuestAddress(e.target.value)} />
        </div>
        <div className="form-group">
          <label>備考</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </div>
        <button type="submit" disabled={submitLoading || (price !== null && !price.can_book)}>
          {submitLoading ? "送信中..." : "予約する"}
        </button>
      </form>
    </div>
  );
}

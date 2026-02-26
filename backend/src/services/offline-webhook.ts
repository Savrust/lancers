const WEBHOOK_URL = process.env.WEBHOOK_OFFLINE_PAYMENT_URL;

export async function notifyOfflineBooking(reservationId: string): Promise<void> {
  if (!WEBHOOK_URL) {
    console.log("[Webhook] WEBHOOK_OFFLINE_PAYMENT_URL not set, skip 0-yen notification");
    return;
  }
  const res = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "offline_booking",
      reservation_id: reservationId,
      timestamp: new Date().toISOString(),
    }),
  });
  if (!res.ok) throw new Error(`Offline webhook failed: ${res.status}`);
}

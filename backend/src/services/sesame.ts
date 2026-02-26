const SESAME_API_KEY = process.env.SESAME_API_KEY;
const SESAME_DEVICE_ID = process.env.SESAME_DEVICE_ID;

export async function createTimeLimitedPasscode(
  startAt: string,
  endAt: string
): Promise<{ passcode: string }> {
  if (!SESAME_API_KEY || !SESAME_DEVICE_ID) {
    const passcode = String(Math.floor(100000 + Math.random() * 900000));
    console.log("[Sesame] Stub passcode (no API key):", passcode);
    return { passcode };
  }
  // Sesame API: create time-limited passcode
  const res = await fetch(`https://api.candyhouse.co/public/sesame/${SESAME_DEVICE_ID}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": SESAME_API_KEY,
    },
    body: JSON.stringify({
      command: "create_passcode",
      passcode_valid_from: new Date(startAt).getTime(),
      passcode_valid_until: new Date(endAt).getTime(),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Sesame API error: ${res.status} ${text}`);
  }
  const data = (await res.json()) as { passcode?: string };
  return { passcode: data.passcode || String(Math.floor(100000 + Math.random() * 900000)) };
}

export async function revokePasscode(passcode: string): Promise<void> {
  if (!SESAME_API_KEY || !SESAME_DEVICE_ID) return;
  await fetch(`https://api.candyhouse.co/public/sesame/${SESAME_DEVICE_ID}/passcode`, {
    method: "DELETE",
    headers: { "Authorization": SESAME_API_KEY },
    body: JSON.stringify({ passcode }),
  });
}

export async function issueSesameKeyAndSendAccess(reservationId: string): Promise<void> {
  const { getDb } = await import("../db/index.js");
  const { sendEmail } = await import("./email.js");
  const db = getDb();
  const r = db.prepare("SELECT * FROM reservations WHERE id = ?").get(reservationId) as any;
  if (!r || !r.start_at || !r.end_at) return;
  const { passcode } = await createTimeLimitedPasscode(r.start_at, r.end_at);
  db.prepare(
    "UPDATE reservations SET key_code = ?, key_issued_at = datetime('now'), key_expires_at = ? WHERE id = ?"
  ).run(passcode, r.end_at, reservationId);
  const email = r.guest_email || (r.member_id ? (db.prepare("SELECT email FROM members WHERE id = ?").get(r.member_id) as any)?.email : null);
  if (email) {
    await sendEmail(
      email,
      "入室案内（カギ番号）",
      `予約ID: ${reservationId}\n入室可能時間: ${r.start_at} ～ ${r.end_at}\nカギ番号: ${passcode}`,
      []
    );
  }
}

const AKERUN_API_KEY = process.env.AKERUN_API_KEY;
const AKERUN_BASE = process.env.AKERUN_BASE_URL || "https://api.akerun.com";

export async function createAkerunKey(memberId: string, planSlug: string, validFrom: string, validUntil: string): Promise<string | null> {
  if (!AKERUN_API_KEY) {
    console.log("[Akerun] Stub: no API key, skip key creation for", memberId);
    return null;
  }
  const schedule = getPlanSchedule(planSlug);
  const res = await fetch(`${AKERUN_BASE}/v1/keys`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${AKERUN_API_KEY}`,
    },
    body: JSON.stringify({
      member_id: memberId,
      valid_from: validFrom,
      valid_until: validUntil,
      schedule,
    }),
  });
  if (!res.ok) throw new Error(`Akerun API error: ${res.status}`);
  const data = (await res.json()) as { id?: string };
  return data.id ?? null;
}

export async function updateAkerunSchedule(keyId: string, schedule: { day_of_week: number; start_time: string; end_time: string }[]): Promise<void> {
  if (!AKERUN_API_KEY) return;
  await fetch(`${AKERUN_BASE}/v1/keys/${keyId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${AKERUN_API_KEY}`,
    },
    body: JSON.stringify({ schedule }),
  });
}

export async function revokeAkerunKey(keyId: string): Promise<void> {
  if (!AKERUN_API_KEY) return;
  await fetch(`${AKERUN_BASE}/v1/keys/${keyId}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${AKERUN_API_KEY}` },
  });
}

function getPlanSchedule(slug: string): { day_of_week: number; start_time: string; end_time: string }[] {
  switch (slug) {
    case "a":
      return [0, 1, 2, 3, 4].map((d) => ({ day_of_week: d, start_time: "09:00", end_time: "17:00" }));
    case "b":
      return [
        ...([0, 1, 2, 3, 4].map((d) => ({ day_of_week: d, start_time: "17:00", end_time: "21:00" }))),
        ...([5, 6].map((d) => ({ day_of_week: d, start_time: "10:00", end_time: "17:00" }))),
      ];
    case "z":
      return [0, 1, 2, 3, 4, 5, 6].map((d) => ({ day_of_week: d, start_time: "07:00", end_time: "23:00" }));
    default:
      return [];
  }
}

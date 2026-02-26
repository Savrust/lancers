const BASE = "";

function getToken(): string | null {
  return localStorage.getItem("member_token");
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  const token = getToken();
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(BASE + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || res.statusText);
  return data as T;
}

export interface Member {
  id: string;
  email: string;
  company_name: string | null;
  address: string | null;
  postal_code: string | null;
  phone: string | null;
}

export async function getMe(): Promise<Member | null> {
  try {
    return await api<Member>("/api/members/me");
  } catch {
    return null;
  }
}

export interface PriceResult {
  amount_cents: number;
  discount_percent: number;
  can_book: boolean;
}

export function getPrice(start_at: string, end_at: string, base_cents = 5000): Promise<PriceResult> {
  const params = new URLSearchParams({ start_at, end_at, base_cents: String(base_cents) });
  return api<PriceResult>(`/api/meeting-room/price?${params}`);
}

export interface CreateReservationBody {
  room_id?: string;
  start_at: string;
  end_at: string;
  payment_type: "card" | "bank" | "post" | "free";
  guest_name?: string;
  guest_email?: string;
  guest_company?: string;
  guest_phone?: string;
  guest_address?: string;
  notes?: string;
}

export interface Reservation {
  id: string;
  start_at: string;
  end_at: string;
  payment_type: string;
  status: string;
  amount_cents: number;
  stripe_invoice_url?: string;
}

export function createReservation(body: CreateReservationBody): Promise<Reservation> {
  return api<Reservation>("/api/meeting-room/reservations", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export interface InquiryBody {
  name: string;
  email: string;
  company?: string;
  desired_date?: string;
  desired_time?: string;
  message?: string;
}

export function createInquiry(body: InquiryBody): Promise<{ id: string; message: string }> {
  return api<{ id: string; message: string }>("/api/inquiries", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  access_hours: string;
  description: string | null;
  price_cents: number | null;
}

export function getPlans(): Promise<SubscriptionPlan[]> {
  return api<SubscriptionPlan[]>("/api/subscription/plans");
}

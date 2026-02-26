export type PaymentType = "card" | "bank" | "post" | "free";
export type ReservationStatus = "pending" | "paid" | "confirmed" | "cancelled" | "completed";

export interface Member {
  id: string;
  email: string;
  company_name: string | null;
  address: string | null;
  postal_code: string | null;
  phone: string | null;
}

export interface Reservation {
  id: string;
  member_id: string | null;
  room_id: string;
  start_at: string;
  end_at: string;
  payment_type: PaymentType;
  status: ReservationStatus;
  amount_cents: number;
  discount_percent: number;
  key_code: string | null;
  guest_company: string | null;
  guest_name: string | null;
  guest_email: string | null;
  guest_phone: string | null;
  guest_address: string | null;
  created_at: string;
}

export type SubscriptionPlanSlug = "trial" | "a" | "b" | "z";
export type SubscriptionMemberStatus = "pending" | "approved" | "active" | "cancelled";

export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: SubscriptionPlanSlug;
  access_hours: string;
  description: string | null;
  price_cents: number | null;
}

export interface SubscriptionMember {
  id: string;
  email: string;
  name: string | null;
  plan_id: string;
  status: SubscriptionMemberStatus;
  valid_from: string | null;
  valid_until: string | null;
}

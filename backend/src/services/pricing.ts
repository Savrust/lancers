/**
 * Dynamic pricing:
 * - 72h before: 25% OFF
 * - 36h before: 50% OFF
 * - 15h before: no new bookings
 */
const HOURS_72_MS = 72 * 60 * 60 * 1000;
const HOURS_36_MS = 36 * 60 * 60 * 1000;
const HOURS_15_MS = 15 * 60 * 60 * 1000;

export function getDynamicPrice(
  startAt: string,
  _endAt: string,
  baseCents: number
): { amount_cents: number; discount_percent: number; can_book: boolean } {
  const start = new Date(startAt).getTime();
  const now = Date.now();
  const diff = start - now;
  if (diff < HOURS_15_MS) {
    return { amount_cents: baseCents, discount_percent: 0, can_book: false };
  }
  if (diff < HOURS_36_MS) {
    return { amount_cents: Math.round(baseCents * 0.5), discount_percent: 50, can_book: true };
  }
  if (diff < HOURS_72_MS) {
    return { amount_cents: Math.round(baseCents * 0.75), discount_percent: 25, can_book: true };
  }
  return { amount_cents: baseCents, discount_percent: 0, can_book: true };
}

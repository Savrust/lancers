-- Members (for meeting room login & auto-fill)
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  company_name TEXT,
  address TEXT,
  postal_code TEXT,
  phone TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Meeting room reservations
CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY,
  member_id TEXT REFERENCES members(id),
  room_id TEXT NOT NULL DEFAULT 'default',
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  payment_type TEXT NOT NULL CHECK (payment_type IN ('card', 'bank', 'post', 'free')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'confirmed', 'cancelled', 'completed')),
  amount_cents INTEGER NOT NULL DEFAULT 0,
  discount_percent INTEGER DEFAULT 0,
  stripe_payment_id TEXT,
  stripe_invoice_url TEXT,
  bank_transfer_reference TEXT,
  key_code TEXT,
  key_issued_at TEXT,
  key_expires_at TEXT,
  invoice_sent_at TEXT,
  receipt_sent_at TEXT,
  reminder_sent_at TEXT,
  calendar_event_id TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  guest_company TEXT,
  guest_name TEXT,
  guest_email TEXT,
  guest_phone TEXT,
  guest_address TEXT,
  notes TEXT
);

-- Quote/inquiry (simplified form → PDF + calendar "仮問い合わせ")
CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT NOT NULL,
  company TEXT,
  desired_date TEXT,
  desired_time TEXT,
  message TEXT,
  calendar_event_id TEXT,
  pdf_sent_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Subscription plans
CREATE TABLE IF NOT EXISTS subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  access_hours TEXT NOT NULL,
  description TEXT,
  price_cents INTEGER,
  wix_plan_id TEXT
);

-- Subscription members (Wix-linked)
CREATE TABLE IF NOT EXISTS subscription_members (
  id TEXT PRIMARY KEY,
  wix_member_id TEXT,
  email TEXT NOT NULL,
  name TEXT,
  id_document_url TEXT,
  id_verified_at TEXT,
  plan_id TEXT REFERENCES subscription_plans(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'active', 'cancelled')),
  valid_from TEXT,
  valid_until TEXT,
  akerun_key_id TEXT,
  stripe_customer_id TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Subscription plan schedule (Akerun access times)
CREATE TABLE IF NOT EXISTS subscription_schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL REFERENCES subscription_members(id),
  day_of_week INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Invoices / documents log
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  reservation_id TEXT REFERENCES reservations(id),
  type TEXT NOT NULL,
  file_path TEXT,
  sent_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_reservations_start ON reservations(start_at);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);
CREATE INDEX IF NOT EXISTS idx_reservations_member ON reservations(member_id);
CREATE INDEX IF NOT EXISTS idx_sub_members_plan ON subscription_members(plan_id);
CREATE INDEX IF NOT EXISTS idx_sub_members_status ON subscription_members(status);

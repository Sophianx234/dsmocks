-- D smocks Cloudflare D1 Initial Schema Migration (SQLite)

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  badge TEXT,
  price REAL NOT NULL,
  compare_at_price REAL,
  short_description TEXT NOT NULL DEFAULT '',
  primary_image_url TEXT NOT NULL,
  gallery_json TEXT NOT NULL DEFAULT '[]',
  colors_json TEXT NOT NULL DEFAULT '[]',
  sizes_json TEXT NOT NULL DEFAULT '["S","M","L","XL","XXL","XXXL"]',
  tags_json TEXT NOT NULL DEFAULT '[]',
  stock INTEGER NOT NULL DEFAULT 24,
  status TEXT NOT NULL DEFAULT 'Active',
  visibility TEXT NOT NULL DEFAULT 'Published',
  publish_date TEXT,
  description_headline TEXT NOT NULL DEFAULT 'Woven strip by strip on traditional northern handlooms.',
  description_html TEXT NOT NULL DEFAULT '',
  craft_highlights_json TEXT NOT NULL DEFAULT '[]',
  details_bullets_json TEXT NOT NULL DEFAULT '[]',
  size_and_fit_bullets_json TEXT NOT NULL DEFAULT '[]',
  care_bullets_json TEXT NOT NULL DEFAULT '[]',
  beyond_compare_json TEXT NOT NULL DEFAULT '{}',
  rating REAL NOT NULL DEFAULT 4.8,
  review_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);

CREATE TABLE IF NOT EXISTS media_assets (
  r2_key TEXT PRIMARY KEY NOT NULL,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  public_url TEXT NOT NULL,
  product_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT 'Others',
  orders_count INTEGER NOT NULL DEFAULT 0,
  total_spent REAL NOT NULL DEFAULT 0,
  avatar_url TEXT NOT NULL DEFAULT '/imgs/products/p-2.jpg',
  is_new INTEGER NOT NULL DEFAULT 1,
  joined_date TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_customers_region ON customers(region);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY NOT NULL,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  collection_summary TEXT NOT NULL,
  items_json TEXT NOT NULL,
  subtotal REAL NOT NULL,
  shipping_fee REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  payment_method TEXT NOT NULL,
  paystack_reference TEXT,
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  paid_at TEXT,
  status TEXT NOT NULL DEFAULT 'Processing',
  delivery_address TEXT NOT NULL,
  delivery_city TEXT NOT NULL,
  delivery_region TEXT NOT NULL DEFAULT '',
  delivery_country TEXT NOT NULL DEFAULT 'Ghana',
  delivery_postal_code TEXT NOT NULL DEFAULT '',
  delivery_lat REAL NOT NULL,
  delivery_lng REAL NOT NULL,
  landmark_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_paystack_ref ON orders(paystack_reference);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT NOT NULL,
  order_number TEXT NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  amount REAL NOT NULL,
  amount_subunits INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GHS',
  channel TEXT NOT NULL DEFAULT 'card',
  payment_method_label TEXT NOT NULL,
  gateway_response TEXT NOT NULL DEFAULT 'Approved',
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Paid',
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);

CREATE TABLE IF NOT EXISTS delivery_zones (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  scope TEXT NOT NULL,
  areas_json TEXT NOT NULL,
  fee_ghs REAL NOT NULL,
  estimated_window TEXT NOT NULL,
  free_delivery_eligible INTEGER NOT NULL DEFAULT 1,
  courier_name TEXT NOT NULL DEFAULT '',
  courier_phone TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS courier_contacts (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  phone_whatsapp TEXT NOT NULL,
  coverage_area TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer',
  email_verified INTEGER NOT NULL DEFAULT 0,
  email_verified_at TEXT,
  verification_token TEXT,
  verification_token_expires_at TEXT,
  reset_token TEXT,
  reset_token_expires_at TEXT,
  avatar_url TEXT NOT NULL DEFAULT '/imgs/products/p-2.jpg',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_verification_token ON users(verification_token);
CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users(reset_token);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS otp_challenges (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_otp_challenges_email_purpose ON otp_challenges(email, purpose);
CREATE INDEX IF NOT EXISTS idx_otp_challenges_user_id ON otp_challenges(user_id);

CREATE TABLE IF NOT EXISTS user_carts (
  user_id TEXT PRIMARY KEY,
  items_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

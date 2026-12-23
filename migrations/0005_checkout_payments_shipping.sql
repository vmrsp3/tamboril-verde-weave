-- Migration 0005: Pedidos server-side, cobranças (Pix/Cartão), webhook idempotente e fila de OP (PLANO-015)

CREATE TABLE IF NOT EXISTS store_orders (
  order_id TEXT PRIMARY KEY,
  access_token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  currency TEXT NOT NULL DEFAULT 'BRL',
  subtotal REAL NOT NULL DEFAULT 0,
  discount_total REAL NOT NULL DEFAULT 0,
  shipping_total REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  installments INTEGER NOT NULL DEFAULT 1,
  shipping_service_id TEXT,
  shipping_quote_type TEXT,
  canonical_payload_json TEXT NOT NULL,
  encripta_op_sync_status TEXT NOT NULL DEFAULT 'awaiting_payment',
  encripta_order_id TEXT,
  encripta_sync_attempts INTEGER NOT NULL DEFAULT 0,
  encripta_last_error TEXT,
  encripta_synced_at TEXT,
  paid_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_store_orders_status ON store_orders(status);
CREATE INDEX IF NOT EXISTS idx_store_orders_op_sync ON store_orders(encripta_op_sync_status);
CREATE INDEX IF NOT EXISTS idx_store_orders_created_at ON store_orders(created_at);

CREATE TABLE IF NOT EXISTS order_payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  external_id TEXT,
  method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  amount REAL NOT NULL,
  pix_payload TEXT,
  qr_code_image TEXT,
  payment_url TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_payments_order_id ON order_payments(order_id);
CREATE INDEX IF NOT EXISTS idx_order_payments_external_id ON order_payments(external_id);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  event_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  order_id TEXT,
  external_id TEXT,
  payload_status TEXT NOT NULL,
  http_status_returned INTEGER NOT NULL DEFAULT 200,
  received_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_order_id ON payment_webhook_events(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_received_at ON payment_webhook_events(received_at);

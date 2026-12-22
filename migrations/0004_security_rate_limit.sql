-- Migration 0004: Proteção contra força bruta no login administrativo via IP hash SHA-256 (PLANO-013)

CREATE TABLE IF NOT EXISTS admin_login_attempts (
  ip_hash TEXT PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  updated_at TEXT NOT NULL
);

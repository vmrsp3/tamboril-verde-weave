-- Migration 0001: Tabelas de Governança Padrão-Ouro Sistema Encripta (Seção 5)

CREATE TABLE IF NOT EXISTS site_integration_settings (
  key TEXT PRIMARY KEY,
  value_encrypted TEXT NOT NULL,
  is_secret INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT 'system'
);

CREATE TABLE IF NOT EXISTS catalog_products (
  encripta_product_id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  sku TEXT,
  gtin TEXT,
  type TEXT NOT NULL DEFAULT 'product',
  name TEXT NOT NULL,
  description TEXT,
  brand TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  featured INTEGER NOT NULL DEFAULT 0,
  display_order INTEGER NOT NULL DEFAULT 0,
  search_keywords_json TEXT NOT NULL DEFAULT '[]',
  price REAL NOT NULL DEFAULT 0,
  compare_at_price REAL,
  currency TEXT NOT NULL DEFAULT 'BRL',
  in_stock INTEGER NOT NULL DEFAULT 1,
  stock_qty INTEGER,
  category_id TEXT,
  category_slug TEXT,
  category_json TEXT,
  subcategory_id TEXT,
  subcategory_slug TEXT,
  subcategory_json TEXT,
  attributes_json TEXT NOT NULL DEFAULT '[]',
  dimensions_json TEXT,
  media_json TEXT NOT NULL DEFAULT '{"cover_url":null,"images":[],"videos":[]}',
  has_variants INTEGER NOT NULL DEFAULT 0,
  options_json TEXT NOT NULL DEFAULT '[]',
  variants_json TEXT NOT NULL DEFAULT '[]',
  source_updated_at TEXT NOT NULL,
  deleted_at TEXT,
  last_synced_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_catalog_products_slug ON catalog_products(slug);
CREATE INDEX IF NOT EXISTS idx_catalog_products_sku ON catalog_products(sku);
CREATE INDEX IF NOT EXISTS idx_catalog_products_category_slug ON catalog_products(category_slug);
CREATE INDEX IF NOT EXISTS idx_catalog_products_subcategory_slug ON catalog_products(subcategory_slug);
CREATE INDEX IF NOT EXISTS idx_catalog_products_featured ON catalog_products(featured);
CREATE INDEX IF NOT EXISTS idx_catalog_products_in_stock ON catalog_products(in_stock);
CREATE INDEX IF NOT EXISTS idx_catalog_products_status ON catalog_products(status);
CREATE INDEX IF NOT EXISTS idx_catalog_products_deleted_at ON catalog_products(deleted_at);
CREATE INDEX IF NOT EXISTS idx_catalog_products_display_order ON catalog_products(display_order);

CREATE TABLE IF NOT EXISTS catalog_categories (
  encripta_category_id TEXT PRIMARY KEY,
  parent_id TEXT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  product_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_catalog_categories_parent ON catalog_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_catalog_categories_slug ON catalog_categories(slug);

CREATE TABLE IF NOT EXISTS webhook_inbox_log (
  delivery_id TEXT PRIMARY KEY,
  event TEXT NOT NULL,
  site_id TEXT,
  http_status_returned INTEGER NOT NULL,
  processed_at TEXT NOT NULL,
  error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_webhook_inbox_processed_at ON webhook_inbox_log(processed_at);

CREATE TABLE IF NOT EXISTS catalog_cache_meta (
  id TEXT PRIMARY KEY,
  catalog_version TEXT,
  etag TEXT,
  last_pulled_at TEXT,
  manifest_json TEXT
);

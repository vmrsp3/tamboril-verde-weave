-- Migration 0003: Ciclo de vida de visibilidade e exclusão lógica de categorias (PLANO-012)

ALTER TABLE catalog_categories ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
ALTER TABLE catalog_categories ADD COLUMN deleted_at TEXT;

CREATE INDEX IF NOT EXISTS idx_catalog_categories_active ON catalog_categories(is_active, deleted_at);

-- Invalida ETags locais anteriores para forçar 1 ciclo imediato de reconciliação mark-and-sweep sem apagar site_integration_settings
UPDATE catalog_cache_meta SET etag = NULL, last_pulled_at = NULL;

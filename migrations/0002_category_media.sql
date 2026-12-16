-- Migration 0002: Mídia e descrição de categorias no padrão de mercado (PLANO-011)

ALTER TABLE catalog_categories ADD COLUMN image_url TEXT;
ALTER TABLE catalog_categories ADD COLUMN description TEXT;

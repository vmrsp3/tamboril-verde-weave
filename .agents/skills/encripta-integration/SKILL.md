---
name: encripta-integration
description: >-
  Diretrizes de modelagem, contratos de dados e arquitetura de integração da loja TamborilArt com o Sistema Encripta. Ative ao desenhar APIs, tipos de produtos, pedidos ou estoque.
---

# Regras Operacionais: Encripta-Integration (TamborilArt — Padrão-Ouro PLANO-010 / PLANO-202)

## Arquitetura Oficial (Cloudflare Pages Functions + D1)
- **Frontend SPA (`src/`)**: consome exclusivamente a camada BFF local em `/api/catalog/*` e `/api/checkout/*`. NUNCA armazenar nem ler chaves do Encripta em `VITE_*`.
- **BFF & Webhook Server (`functions/api/`)**:
  - `POST /api/webhooks/encripta/catalog`: receptor push com verificação `rawBody` HMAC-SHA256 (`v1=<hex>`), proteção anti-replay (`<= 300s`), idempotência por `delivery_id` (`webhook_inbox_log`), proteção anti-atraso (`updated_at >= source_updated_at`) e suporte a `integration.ping`, `product.upserted`, `product.stock_price_updated`, `product.deleted` e `catalog.full_sync`.
  - `GET /api/catalog/manifest`, `GET /api/catalog/categories`, `GET /api/catalog/products`, `GET /api/catalog/products/:idOrSlug`: proxy Pull API com `X-API-Key`, `If-None-Match`/`304`, cache TTL e modos `hybrid | pull | push`.
  - `POST /api/checkout/coupons/validate` e `POST /api/checkout/orders`: validação de cupons (Bloco B) e despacho canônico de pedidos (Bloco C) para `ENCRIPTA_ORDERS_WEBHOOK_URL?org_id=...` autenticado por `X-API-Key` + assinatura HMAC.
  - `GET/POST /api/admin/encripta/settings`, `POST /api/admin/encripta/resync`, `GET /api/admin/encripta/status`: protegidos por sessão `HttpOnly` assinada (`SITE_ADMIN_PASSWORD`) e cifragem AES-256-GCM (`SITE_ENCRYPTION_KEY`) das 15 variáveis da Seção 1.

## Governança D1 (5 Tabelas)
- `site_integration_settings`
- `catalog_products`
- `catalog_categories`
- `webhook_inbox_log`
- `catalog_cache_meta`

## Contratos Canônicos Obrigatórios
- Definições compartilhadas em `src/types/encripta.ts` (sem acoplamento Node/browser para reutilização em `src/` e `functions/`).
- Suporte completo a `media.images[]` + `media.videos[]` (`youtube`, `vimeo`, `mp4`, `hls`), `dimensions`, `attributes[]`, `compare_at_price`, `stock_qty` nullable e grade de variações (`has_variants`, `options[]`, `variants[]`).

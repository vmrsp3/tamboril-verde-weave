import { describe, it, expect } from 'vitest';
import { getCatalogProductByIdOrSlug, listCategories, queryCatalogProducts } from '../functions/_lib/catalogStore';
import { computeHmacSha256Hex } from '../functions/_lib/crypto';
import { PagesEnv } from '../functions/_lib/env';
import { saveSettingsPatch } from '../functions/_lib/settings';
import { handleCatalogWebhook } from '../functions/api/webhooks/encripta/catalog';
import { EncriptaCanonicalProduct } from '../src/types/encripta';
import { createTestD1Database } from './helpers/mockD1';

function makeProduct(overrides: Partial<EncriptaCanonicalProduct> = {}): EncriptaCanonicalProduct {
  return {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    slug: 'aparador-pequi-raiz-01',
    sku: 'TAM-APA-01',
    gtin: '7890000000010',
    type: 'product',
    name: 'Aparador Raiz de Pequi',
    description: 'Peça única esculpida em Iporá-GO.',
    brand: 'TamborilArt',
    status: 'active',
    featured: true,
    display_order: 1,
    search_keywords: ['aparador', 'pequi', 'cerrado'],
    updated_at: '2026-12-15T12:00:00.000Z',
    price: 3500,
    compare_at_price: 4200,
    currency: 'BRL',
    in_stock: true,
    stock_qty: 1,
    category: { id: 'cat-1', name: 'Aparadores', slug: 'aparadores-criados' },
    subcategory: { id: 'sub-1', name: 'Aparadores Slim', slug: 'aparadores-slim' },
    attributes: [{ id: 'madeira', value_name: 'Pequi' }],
    dimensions: { weight: 14, weight_unit: 'KG', width: 40, height: 80, depth: 120, dimension_unit: 'CM' },
    media: {
      cover_url: 'https://cdn.example.com/apa1.jpg',
      images: [{ id: 'img-1', url: 'https://cdn.example.com/apa1.jpg', order: 0, is_cover: true }],
      videos: [],
    },
    ...overrides,
  };
}

async function buildSignedWebhookRequest(options: {
  url?: string;
  secret: string;
  siteId: string;
  event: string;
  deliveryId: string;
  envelope: Record<string, unknown>;
  timestamp?: number;
  signatureOverride?: string;
  extraHeaders?: Record<string, string>;
}): Promise<Request> {
  const rawBody = JSON.stringify(options.envelope);
  const ts = options.timestamp ?? Math.floor(Date.now() / 1000);
  const hex = await computeHmacSha256Hex(options.secret, `${ts}.${rawBody}`);
  return new Request(options.url || 'https://tamborilart.com.br/api/webhooks/encripta/catalog', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Encripta-Event': options.event,
      'X-Encripta-Delivery-Id': options.deliveryId,
      'X-Encripta-Site-Id': options.siteId,
      'X-Encripta-Timestamp': String(ts),
      'X-Encripta-Signature': options.signatureOverride || `v1=${hex}`,
      ...options.extraHeaders,
    },
    body: rawBody,
  });
}

describe('Webhook Receptor HMAC-SHA256 (/api/webhooks/encripta/catalog)', () => {
  const masterKey = 'chave-mestra-super-secreta-aes-256-gcm-tamboril';
  const siteId = '11111111-1111-4111-8111-111111111111';
  const webhookSecret = 'enc_whsec_test_secret_12345';

  async function setupEnv(extra: Record<string, string> = {}): Promise<PagesEnv> {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: masterKey, SITE_ADMIN_PASSWORD: 'admin' };
    await saveSettingsPatch(db, env, {
      ENCRIPTA_SITE_ID: siteId,
      ENCRIPTA_WEBHOOK_SIGNING_SECRET: webhookSecret,
      ...extra,
    });
    return env;
  }

  it('rejeita assinatura inválida, timestamp expirado, Site-Id errado e token adicional errado', async () => {
    const env = await setupEnv({
      ENCRIPTA_WEBHOOK_AUTH_TOKEN: 'segredo-extra',
      ENCRIPTA_WEBHOOK_CUSTOM_HEADER_NAME: 'X-Site-Token',
    });

    // Token adicional ausente -> 401
    const reqNoToken = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'integration.ping',
      deliveryId: 'del-1',
      envelope: { event: 'integration.ping', delivery_id: 'del-1', site_id: siteId, data: {} },
    });
    expect((await handleCatalogWebhook(reqNoToken, env)).status).toBe(401);

    // Site ID errado -> 403
    const reqBadSite = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId: '99999999-9999-4999-8999-999999999999',
      event: 'integration.ping',
      deliveryId: 'del-2',
      envelope: { event: 'integration.ping', delivery_id: 'del-2', data: {} },
      extraHeaders: { 'X-Site-Token': 'segredo-extra' },
    });
    expect((await handleCatalogWebhook(reqBadSite, env)).status).toBe(403);

    // Timestamp expirado (>300s) -> 401
    const oldTs = Math.floor(Date.now() / 1000) - 400;
    const reqOldTs = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'integration.ping',
      deliveryId: 'del-3',
      timestamp: oldTs,
      envelope: { event: 'integration.ping', delivery_id: 'del-3', site_id: siteId, data: {} },
      extraHeaders: { 'X-Site-Token': 'segredo-extra' },
    });
    expect((await handleCatalogWebhook(reqOldTs, env)).status).toBe(401);

    // Assinatura adulterada -> 401
    const reqBadSig = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'integration.ping',
      deliveryId: 'del-4',
      signatureOverride: `v1=${'a'.repeat(64)}`,
      envelope: { event: 'integration.ping', delivery_id: 'del-4', site_id: siteId, data: {} },
      extraHeaders: { 'X-Site-Token': 'segredo-extra' },
    });
    expect((await handleCatalogWebhook(reqBadSig, env)).status).toBe(401);
  });

  it('processa os 5 eventos, retorna publication_url, garante idempotência e ignora evento mais antigo', async () => {
    const env = await setupEnv();

    // 1. integration.ping
    const reqPing = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'integration.ping',
      deliveryId: 'del-ping-1',
      envelope: {
        event: 'integration.ping',
        delivery_id: 'del-ping-1',
        site_id: siteId,
        data: { message: 'pong' },
      },
    });
    const resPing = await handleCatalogWebhook(reqPing, env);
    expect(resPing.status).toBe(200);
    expect(await resPing.json()).toEqual({ ok: true, delivery_id: 'del-ping-1' });

    // 2. product.upserted
    const prod = makeProduct();
    const reqUpsert = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'product.upserted',
      deliveryId: 'del-upsert-1',
      envelope: {
        event: 'product.upserted',
        delivery_id: 'del-upsert-1',
        site_id: siteId,
        data: { product: prod },
      },
    });
    const resUpsert = await handleCatalogWebhook(reqUpsert, env);
    expect(resUpsert.status).toBe(200);
    const jsonUpsert = await resUpsert.json();
    expect(jsonUpsert).toEqual({
      ok: true,
      delivery_id: 'del-upsert-1',
      external_product_id: prod.id,
      publication_url: 'https://tamborilart.com.br/produto/aparador-pequi-raiz-01',
    });

    // Idempotência: mesmo delivery_id com preço alterado NÃO sobrescreve e retorna duplicate: true
    const reqDup = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'product.upserted',
      deliveryId: 'del-upsert-1',
      envelope: {
        event: 'product.upserted',
        delivery_id: 'del-upsert-1',
        site_id: siteId,
        data: { product: { ...prod, price: 9999 } },
      },
    });
    const resDup = await handleCatalogWebhook(reqDup, env);
    expect(await resDup.json()).toEqual({ ok: true, delivery_id: 'del-upsert-1', duplicate: true });
    expect((await getCatalogProductByIdOrSlug(env.DB, prod.slug))?.price).toBe(3500);

    // 3. product.stock_price_updated (mais novo -> aplica)
    const newerProd = makeProduct({ price: 3790, updated_at: '2026-12-15T13:00:00.000Z' });
    const reqStock = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'product.stock_price_updated',
      deliveryId: 'del-stock-1',
      envelope: {
        event: 'product.stock_price_updated',
        delivery_id: 'del-stock-1',
        site_id: siteId,
        data: { product: newerProd },
      },
    });
    await handleCatalogWebhook(reqStock, env);
    expect((await getCatalogProductByIdOrSlug(env.DB, prod.id))?.price).toBe(3790);

    // Evento atrasado (updated_at < source_updated_at) -> ignorado!
    const staleProd = makeProduct({ price: 1200, updated_at: '2026-12-15T11:00:00.000Z' });
    const reqStale = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'product.upserted',
      deliveryId: 'del-stale-1',
      envelope: {
        event: 'product.upserted',
        delivery_id: 'del-stale-1',
        site_id: siteId,
        data: { product: staleProd },
      },
    });
    const resStale = await handleCatalogWebhook(reqStale, env);
    expect(await resStale.json()).toMatchObject({ ok: true, ignored_stale: true });
    expect((await getCatalogProductByIdOrSlug(env.DB, prod.id))?.price).toBe(3790);

    // 4. catalog.full_sync
    const prod2 = makeProduct({
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      slug: 'luminaria-ipe-02',
      sku: 'TAM-LUM-02',
      name: 'Luminária Ipê',
      price: 1290,
      updated_at: '2026-12-15T13:10:00.000Z',
    });
    const reqFull = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'catalog.full_sync',
      deliveryId: 'del-full-1',
      envelope: {
        event: 'catalog.full_sync',
        delivery_id: 'del-full-1',
        site_id: siteId,
        data: { products: [prod2] },
      },
    });
    const resFull = await handleCatalogWebhook(reqFull, env);
    expect(await resFull.json()).toMatchObject({ ok: true, synced_count: 1 });
    expect((await queryCatalogProducts(env.DB)).total).toBe(2);

    // 5. product.deleted
    const reqDel = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'product.deleted',
      deliveryId: 'del-del-1',
      envelope: {
        event: 'product.deleted',
        delivery_id: 'del-del-1',
        site_id: siteId,
        data: { id: prod.id, deleted_at: '2026-12-15T14:00:00.000Z' },
      },
    });
    expect((await handleCatalogWebhook(reqDel, env)).status).toBe(200);
    expect(await getCatalogProductByIdOrSlug(env.DB, prod.id)).toBeNull();
    expect((await queryCatalogProducts(env.DB)).total).toBe(1);
  });

  it('respeita flags de ocultação, impede ressurreição por evento atrasado, suporta category.* com cascata e full_sync multi-lote', async () => {
    const env = await setupEnv();

    // 1. Insere 2 produtos em categorias distintas
    const prodA = makeProduct({
      id: '10000000-0000-4000-8000-000000000001',
      slug: 'peca-a',
      sku: 'SKU-A',
      category: { id: 'cat-a', name: 'Categoria A', slug: 'categoria-a' },
      subcategory: { id: 'sub-a', name: 'Subcategoria A', slug: 'sub-a' },
      updated_at: '2026-12-20T10:00:00.000Z',
    });
    const prodB = makeProduct({
      id: '10000000-0000-4000-8000-000000000002',
      slug: 'peca-b',
      sku: 'SKU-B',
      category: { id: 'cat-b', name: 'Categoria B', slug: 'categoria-b' },
      subcategory: null,
      updated_at: '2026-12-20T10:00:00.000Z',
    });
    const prodC = makeProduct({
      id: '10000000-0000-4000-8000-000000000003',
      slug: 'peca-c',
      sku: 'SKU-C',
      category: { id: 'cat-c', name: 'Categoria C', slug: 'categoria-c' },
      subcategory: null,
      updated_at: '2026-12-20T10:00:00.000Z',
    });

    for (const [idx, p] of [prodA, prodB, prodC].entries()) {
      const req = await buildSignedWebhookRequest({
        secret: webhookSecret,
        siteId,
        event: 'product.upserted',
        deliveryId: `del-seed-${idx}`,
        envelope: { event: 'product.upserted', delivery_id: `del-seed-${idx}`, site_id: siteId, data: { product: p } },
      });
      expect((await handleCatalogWebhook(req, env)).status).toBe(200);
    }

    // 2. product.upserted com visible: false oculta prodB e sua categoria órfã cat-b
    const reqHide = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'product.upserted',
      deliveryId: 'del-hide-b',
      envelope: {
        event: 'product.upserted',
        delivery_id: 'del-hide-b',
        site_id: siteId,
        data: {
          product: { ...prodB, visible: false, updated_at: '2026-12-20T11:00:00.000Z' },
        },
      },
    });
    expect((await handleCatalogWebhook(reqHide, env)).status).toBe(200);
    expect(await getCatalogProductByIdOrSlug(env.DB, prodB.id)).toBeNull();
    expect((await listCategories(env.DB)).find((c) => c.slug === 'categoria-b')).toBeUndefined();

    // 3. product.deleted em prodC seguido de product.upserted atrasado NÃO ressuscita prodC
    const reqDelC = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'product.deleted',
      deliveryId: 'del-c-1',
      envelope: {
        event: 'product.deleted',
        delivery_id: 'del-c-1',
        site_id: siteId,
        data: { id: prodC.id, deleted_at: '2026-12-20T12:00:00.000Z' },
      },
    });
    expect((await handleCatalogWebhook(reqDelC, env)).status).toBe(200);
    expect(await getCatalogProductByIdOrSlug(env.DB, prodC.id)).toBeNull();

    const reqResurrectStale = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'product.upserted',
      deliveryId: 'del-c-stale',
      envelope: {
        event: 'product.upserted',
        delivery_id: 'del-c-stale',
        site_id: siteId,
        data: {
          product: { ...prodC, updated_at: '2026-12-20T11:30:00.000Z' },
        },
      },
    });
    expect(await (await handleCatalogWebhook(reqResurrectStale, env)).json()).toMatchObject({
      ok: true,
      ignored_stale: true,
    });
    expect(await getCatalogProductByIdOrSlug(env.DB, prodC.id)).toBeNull();

    // 4. category.upserted e category.deleted em cascata (remove pai cat-a e oculta sub-a)
    const reqCatUpsert = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'category.upserted',
      deliveryId: 'del-cat-up',
      envelope: {
        event: 'category.upserted',
        delivery_id: 'del-cat-up',
        site_id: siteId,
        data: { category: { id: 'cat-a', name: 'Categoria A Renomeada', slug: 'categoria-a' } },
      },
    });
    expect((await handleCatalogWebhook(reqCatUpsert, env)).status).toBe(200);
    expect((await listCategories(env.DB)).find((c) => c.id === 'cat-a')?.name).toBe('Categoria A Renomeada');

    const reqCatDel = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'category.deleted',
      deliveryId: 'del-cat-del',
      envelope: {
        event: 'category.deleted',
        delivery_id: 'del-cat-del',
        site_id: siteId,
        data: { id: 'cat-a', deleted_at: '2026-12-20T13:00:00.000Z' },
      },
    });
    const catDelJson = await (await handleCatalogWebhook(reqCatDel, env)).json();
    expect(catDelJson).toMatchObject({ ok: true, external_category_id: 'cat-a' });
    expect(catDelJson.pruned_categories_count).toBeGreaterThanOrEqual(2);
    expect(await listCategories(env.DB)).toEqual([]);

    // 5. catalog.full_sync multi-lote (2 lotes): mantém apenas prodD e prodE, arquivando prodA
    const prodD = makeProduct({
      id: '10000000-0000-4000-8000-000000000004',
      slug: 'peca-d',
      sku: 'SKU-D',
      category: { id: 'cat-d', name: 'Categoria D', slug: 'categoria-d' },
      subcategory: null,
      updated_at: '2026-12-20T14:00:00.000Z',
    });
    const prodE = makeProduct({
      id: '10000000-0000-4000-8000-000000000005',
      slug: 'peca-e',
      sku: 'SKU-E',
      category: { id: 'cat-e', name: 'Categoria E', slug: 'categoria-e' },
      subcategory: null,
      updated_at: '2026-12-20T14:00:00.000Z',
    });

    const reqBatch0 = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'catalog.full_sync',
      deliveryId: 'del-sync-b0',
      envelope: {
        event: 'catalog.full_sync',
        delivery_id: 'del-sync-b0',
        site_id: siteId,
        data: { sync_id: 'sync-01', batch_index: 0, total_batches: 2, products: [prodD] },
      },
    });
    const b0Json = await (await handleCatalogWebhook(reqBatch0, env)).json();
    expect(b0Json.pruned_products_count).toBeUndefined();
    expect(await getCatalogProductByIdOrSlug(env.DB, prodA.id)).not.toBeNull();

    const reqBatch1 = await buildSignedWebhookRequest({
      secret: webhookSecret,
      siteId,
      event: 'catalog.full_sync',
      deliveryId: 'del-sync-b1',
      envelope: {
        event: 'catalog.full_sync',
        delivery_id: 'del-sync-b1',
        site_id: siteId,
        data: { sync_id: 'sync-01', batch_index: 1, total_batches: 2, products: [prodE] },
      },
    });
    const b1Json = await (await handleCatalogWebhook(reqBatch1, env)).json();
    expect(b1Json.pruned_products_count).toBe(1);
    expect(await getCatalogProductByIdOrSlug(env.DB, prodA.id)).toBeNull();
    expect(await getCatalogProductByIdOrSlug(env.DB, prodD.id)).not.toBeNull();
    expect(await getCatalogProductByIdOrSlug(env.DB, prodE.id)).not.toBeNull();
  });
});

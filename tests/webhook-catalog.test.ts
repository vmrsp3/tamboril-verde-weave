import { describe, it, expect } from 'vitest';
import { getCatalogProductByIdOrSlug, queryCatalogProducts } from '../functions/_lib/catalogStore';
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
});

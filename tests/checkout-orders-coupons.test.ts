import { describe, it, expect, vi, afterEach } from 'vitest';
import { upsertCanonicalProduct } from '../functions/_lib/catalogStore';
import { verifyEncriptaSignature } from '../functions/_lib/crypto';
import { PagesEnv } from '../functions/_lib/env';
import { saveSettingsPatch } from '../functions/_lib/settings';
import { handleValidateCoupon } from '../functions/api/checkout/coupons/validate';
import { buildCanonicalOrderPayload, handleCreateOrder } from '../functions/api/checkout/orders';
import { createTestD1Database } from './helpers/mockD1';

describe('Checkout Orders & Coupons Endpoints (Blocos B e C)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('monta payload canônico padrão-ouro (Seção 4.3) e envia assinado ao ecommerce-webhook?org_id=...', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm' };
    const siteId = '11111111-1111-4111-8111-111111111111';
    const orgId = '22222222-2222-4222-8222-222222222222';
    const webhookSecret = 'enc_whsec_orders_test_999';

    await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'https://demo.supabase.co/functions/v1/site-catalog-api',
      ENCRIPTA_SITE_ID: siteId,
      ENCRIPTA_ORG_ID: orgId,
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_orders_123',
      ENCRIPTA_WEBHOOK_SIGNING_SECRET: webhookSecret,
      ENCRIPTA_ORDERS_WEBHOOK_URL: 'https://demo.supabase.co/functions/v1/ecommerce-webhook',
    });

    await upsertCanonicalProduct(db, {
      id: 'prod-uuid-1',
      slug: 'centro-mesa-tamboril',
      sku: 'TAMB-001',
      gtin: null,
      type: 'product',
      name: 'Centro de Mesa Tamboril',
      description: 'Peça autoral.',
      brand: 'TamborilArt',
      status: 'active',
      featured: false,
      display_order: 1,
      search_keywords: [],
      updated_at: '2026-12-21T12:00:00.000Z',
      price: 199.9,
      compare_at_price: null,
      currency: 'BRL',
      in_stock: true,
      stock_qty: 5,
      category: null,
      subcategory: null,
      attributes: [],
      dimensions: { weight: 2, weight_unit: 'KG', width: 30, height: 10, depth: 30, dimension_unit: 'CM' },
      media: { cover_url: null, images: [], videos: [] },
    });

    let capturedUrl = '';
    let capturedHeaders: Headers | null = null;
    let capturedRawBody = '';

    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.includes('/v1/promotions/validate')) {
        return new Response(
          JSON.stringify({
            valid: true,
            promotion_id: 'promo-bemvindo',
            kind: 'coupon',
            discount_type: 'percent',
            discount_value: 10,
            discount_amount: 19.99,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      capturedUrl = url;
      capturedHeaders = new Headers(init?.headers);
      capturedRawBody = String(init?.body || '');
      return new Response(JSON.stringify({ ok: true, id: 'enc-ord-777' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const req = new Request('https://site.local/api/checkout/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: 'PED-2026-000142',
        paymentMethod: 'concierge_whatsapp',
        couponCode: 'BEMVINDO10',
        subtotal: 199.9,
        discount: 19.99,
        shippingCost: 42,
        total: 221.91,
        customer: {
          fullName: 'Nome Completo do Cliente',
          document: '00000000000',
          email: 'cliente@exemplo.com',
          phone: '+5511999999999',
          address: {
            zipCode: '01001-000',
            street: 'Praça da Sé',
            number: '100',
            complement: 'Apto 12',
            neighborhood: 'Sé',
            city: 'São Paulo',
            state: 'SP',
          },
        },
        shipping: {
          serviceId: 'carrier_standard',
          carrierName: 'Envio Rodoviário / Expresso',
          price: 42,
          estimatedDaysMax: 8,
        },
        items: [
          {
            productId: 'prod-uuid-1',
            sku: 'TAMB-001',
            name: 'Centro de Mesa Tamboril',
            variantId: null,
            quantity: 1,
            unitPrice: 199.9,
          },
        ],
      }),
    });

    const res = await handleCreateOrder(req, env);
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.encripta_sync_status).toBe('synced');
    expect(json.encripta_order_id).toBe('enc-ord-777');
    expect(json.canonical_payload).toBeUndefined();
    expect(json.summary).toEqual({
      subtotal: 199.9,
      discount_total: 19.99,
      shipping_total: 42,
      total: 221.91,
      currency: 'BRL',
      status: 'pending',
      payment_status: 'pending',
      shipping_quote_type: 'estimated',
    });
    expect(capturedUrl).toBe(`https://demo.supabase.co/functions/v1/ecommerce-webhook?org_id=${orgId}`);
    expect(capturedHeaders?.get('X-API-Key')).toBe('enc_cat_orders_123');

    // Confirma assinatura HMAC do envio do pedido
    const sigCheck = await verifyEncriptaSignature({
      secret: webhookSecret,
      timestampHeader: capturedHeaders?.get('X-Encripta-Timestamp') || null,
      rawBody: capturedRawBody,
      signatureHeader: capturedHeaders?.get('X-Encripta-Signature') || null,
    });
    expect(sigCheck.ok).toBe(true);

    const sent = JSON.parse(capturedRawBody);
    expect(sent.source_platform).toBe('SITE:tamboril-art');
    expect(sent.site_id).toBe(siteId);
    expect(sent.shipping_address.country).toBe('BR');
    expect(sent.shipping_address.zip_code).toBe('01001000');
    expect(sent.coupon_code).toBe('BEMVINDO10');
    expect(sent.items[0]).toMatchObject({
      product_id: 'prod-uuid-1',
      external_product_id: 'prod-uuid-1',
      sku: 'TAMB-001',
      quantity: 1,
    });
  });

  it('valida cupom via proxy quando configurado e retorna fallback limpo quando não configurado', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm' };

    // Sem ENCRIPTA_PROMOTIONS_API_URL configurada
    const reqLocal = new Request('https://site.local/api/checkout/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'bemvindo10', order_value: 200 }),
    });
    const resLocal = await handleValidateCoupon(reqLocal, env);
    expect(resLocal.status).toBe(200);
    expect(await resLocal.json()).toMatchObject({ valid: false, reason: 'not_found' });

    // Com ENCRIPTA_PROMOTIONS_API_URL configurada
    await saveSettingsPatch(db, env, {
      ENCRIPTA_PROMOTIONS_API_URL: 'https://demo.supabase.co/functions/v1/promotions-manager',
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_promo_01',
    });

    vi.stubGlobal('fetch', async () => {
      return new Response(
        JSON.stringify({
          valid: true,
          reason: null,
          promotion_id: 'promo-123',
          kind: 'coupon',
          discount_type: 'percent',
          discount_value: 10,
          discount_amount: 50,
          min_order_value: 100,
          expires_at: '2027-01-01T00:00:00.000Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const reqProxy = new Request('https://site.local/api/checkout/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'BEMVINDO10', order_value: 500 }),
    });
    const resProxy = await handleValidateCoupon(reqProxy, env);
    expect(await resProxy.json()).toMatchObject({
      valid: true,
      promotion_id: 'promo-123',
      discount_amount: 50,
    });

    // Smoke test helper direto
    const built = buildCanonicalOrderPayload({
      paymentMethod: 'pix',
      subtotal: 100,
      discount: 10,
      shippingCost: 20,
      total: 110,
      customer: {
        fullName: 'Maria',
        document: '123',
        email: 'm@m.com',
        phone: '119',
        address: { zipCode: '76200000', street: 'R1', number: '1', neighborhood: 'Centro', city: 'Iporá', state: 'GO' },
      },
      shipping: { carrierName: 'Ateliê', price: 20 },
      items: [{ productId: 'p1', name: 'P1', quantity: 1, unitPrice: 100 }],
    });
    expect(built.total).toBe(110);
  });

  it('deriva automaticamente {ENCRIPTA_API_BASE_URL}/v1/promotions/validate quando ENCRIPTA_PROMOTIONS_API_URL está vazia', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm' };

    await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'http://127.0.0.1:54321/functions/v1/site-catalog-api/',
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_auto_promo',
      ENCRIPTA_PROMOTIONS_API_URL: '',
    });

    let requestedUrl = '';
    vi.stubGlobal('fetch', async (url: string) => {
      requestedUrl = url;
      return new Response(
        JSON.stringify({
          valid: true,
          promotion_id: 'auto-1',
          kind: 'coupon',
          discount_type: 'fixed',
          discount_value: 25,
          discount_amount: 25,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const req = new Request('https://site.local/api/checkout/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'AUTO25', order_value: 150 }),
    });
    const res = await handleValidateCoupon(req, env);
    expect(requestedUrl).toBe('http://127.0.0.1:54321/functions/v1/site-catalog-api/v1/promotions/validate');
    expect(await res.json()).toMatchObject({ valid: true, discount_amount: 25 });
  });
});

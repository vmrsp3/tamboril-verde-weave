import { describe, it, expect, vi, afterEach } from 'vitest';
import { setCacheMeta, upsertCanonicalProduct } from '../functions/_lib/catalogStore';
import { PagesEnv } from '../functions/_lib/env';
import { saveSettingsPatch } from '../functions/_lib/settings';
import { handleAdminLogin } from '../functions/api/admin/auth/login';
import { handleAdminMe } from '../functions/api/admin/auth/me';
import { handleGetManifest } from '../functions/api/catalog/manifest';
import { handleCreateOrder } from '../functions/api/checkout/orders';
import { createTestD1Database } from './helpers/mockD1';

describe('Blindagem de Segurança Pré-Produção (PLANO-013)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('impede manipulação de preço, desconto, cupom e status="paid" via F12 e não vaza canonical_payload/site_id', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = {
      DB: db,
      SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm',
      SITE_ADMIN_PASSWORD: 'StrongAdminPassword!123',
    };
    const siteId = '11111111-1111-4111-8111-111111111111';

    await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'https://demo.supabase.co/functions/v1/site-catalog-api',
      ENCRIPTA_SITE_ID: siteId,
      ENCRIPTA_ORG_ID: '22222222-2222-4222-8222-222222222222',
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_sec_01',
      ENCRIPTA_WEBHOOK_SIGNING_SECRET: 'enc_whsec_sec_01',
      ENCRIPTA_ORDERS_WEBHOOK_URL: 'https://demo.supabase.co/functions/v1/ecommerce-webhook',
    });

    await upsertCanonicalProduct(db, {
      id: 'prod-real-1',
      slug: 'mesa-raiz-ipe',
      sku: 'TAM-MESA-01',
      gtin: null,
      type: 'product',
      name: 'Mesa Raiz de Ipê',
      description: 'Peça única.',
      brand: 'TamborilArt',
      status: 'active',
      featured: true,
      display_order: 1,
      search_keywords: [],
      updated_at: '2026-12-21T12:00:00.000Z',
      price: 3500,
      compare_at_price: null,
      currency: 'BRL',
      in_stock: true,
      stock_qty: 2,
      category: null,
      subcategory: null,
      attributes: [],
      dimensions: { weight: 30, weight_unit: 'KG', width: 90, height: 78, depth: 180, dimension_unit: 'CM' },
      media: { cover_url: null, images: [], videos: [] },
    });

    let sentToEncripta: Record<string, unknown> | null = null;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.includes('/v1/promotions/validate')) {
        return new Response(JSON.stringify({ valid: false, reason: 'not_found', discount_amount: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      sentToEncripta = JSON.parse(String(init?.body || '{}'));
      return new Response(JSON.stringify({ ok: true, id: 'ord-safe-1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    // Tentativa de fraude simulando requisição alterada no Console (F12)
    // Mesa Raiz de Ipê: cubagem (90*78*180)/6000 = 210.6 kg -> SP base 390 + (210.6 - 20)*4.5 = 1247.7 -> 1248
    const tamperedReq = new Request('https://site.local/api/checkout/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: 'PED-2026-TAMPER',
        status: 'paid',
        paymentMethod: 'concierge_whatsapp',
        couponCode: 'FAKE99',
        subtotal: 0.01,
        discount: 3499.99,
        shippingCost: 0.01,
        total: 0.01,
        customer: {
          fullName: 'Cliente Teste',
          document: '00000000000',
          email: 'cliente@exemplo.com',
          phone: '11999999999',
          address: {
            zipCode: '01001000',
            street: 'Praça da Sé',
            number: '1',
            neighborhood: 'Sé',
            city: 'São Paulo',
            state: 'SP',
          },
        },
        shipping: { carrierName: 'Falsa', price: 0.01 },
        items: [{ productId: 'prod-real-1', name: 'Falso', quantity: 1, unitPrice: 0.01 }],
      }),
    });

    const res = await handleCreateOrder(tamperedReq, env);
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(sentToEncripta).not.toBeNull();
    expect(sentToEncripta!.subtotal).toBe(3500);
    expect(sentToEncripta!.discount_total).toBe(0);
    expect(sentToEncripta!.shipping_total).toBe(1248);
    expect(sentToEncripta!.total).toBe(4748);
    expect(sentToEncripta!.status).toBe('pending');
    expect((sentToEncripta!.payment as { status: string; paid_at: string | null }).status).toBe('pending');
    expect((sentToEncripta!.payment as { status: string; paid_at: string | null }).paid_at).toBeNull();
    expect(sentToEncripta!.coupon_code).toBeNull();

    // Resposta pública NÃO expõe canonical_payload nem site_id
    expect(json.canonical_payload).toBeUndefined();
    expect(json.site_id).toBeUndefined();
    expect(json.summary).toEqual({
      subtotal: 3500,
      discount_total: 0,
      shipping_total: 1248,
      total: 4748,
      currency: 'BRL',
      status: 'pending',
      payment_status: 'pending',
      shipping_quote_type: 'estimated',
    });
  });

  it('rejeita produto inexistente (400) e produto sem estoque (409) no checkout integrado', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm' };

    await saveSettingsPatch(db, env, {
      ENCRIPTA_ORDERS_WEBHOOK_URL: 'https://demo.supabase.co/functions/v1/ecommerce-webhook',
    });

    await upsertCanonicalProduct(db, {
      id: 'prod-oos',
      slug: 'peca-esgotada',
      sku: 'TAM-OOS',
      gtin: null,
      type: 'product',
      name: 'Peça Esgotada',
      description: '',
      brand: 'TamborilArt',
      status: 'active',
      featured: false,
      display_order: 1,
      search_keywords: [],
      updated_at: '2026-12-21T12:00:00.000Z',
      price: 900,
      compare_at_price: null,
      currency: 'BRL',
      in_stock: false,
      stock_qty: 0,
      category: null,
      subcategory: null,
      attributes: [],
      dimensions: { weight: 1, weight_unit: 'KG', width: 10, height: 10, depth: 10, dimension_unit: 'CM' },
      media: { cover_url: null, images: [], videos: [] },
    });

    const baseCustomer = {
      fullName: 'Maria',
      document: '00000000000',
      email: 'maria@exemplo.com',
      phone: '11999999999',
      address: {
        zipCode: '01001000',
        street: 'Rua A',
        number: '10',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
      },
    };

    const reqUnknown = new Request('https://site.local/api/checkout/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentMethod: 'pix',
        shippingCost: 0,
        customer: baseCustomer,
        shipping: { carrierName: 'Ateliê', price: 0 },
        items: [{ productId: 'nao-existe', name: 'X', quantity: 1, unitPrice: 10 }],
      }),
    });
    expect((await handleCreateOrder(reqUnknown, env)).status).toBe(400);

    const reqOos = new Request('https://site.local/api/checkout/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentMethod: 'pix',
        shippingCost: 0,
        customer: baseCustomer,
        shipping: { carrierName: 'Ateliê', price: 0 },
        items: [{ productId: 'prod-oos', name: 'Peça Esgotada', quantity: 1, unitPrice: 900 }],
      }),
    });
    expect((await handleCreateOrder(reqOos, env)).status).toBe(409);
  });

  it('minimiza GET /api/catalog/manifest removendo metadados internos', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm' };

    await saveSettingsPatch(db, env, {
      ENCRIPTA_SITE_ID: '11111111-1111-4111-8111-111111111111',
      ENCRIPTA_SYNC_MODE: 'push',
      ENCRIPTA_CHECKOUT_MODE: 'whatsapp_quote',
      ENCRIPTA_SHIPPING_ORIGIN_ZIP: '76202664',
    });
    await setCacheMeta(db, {
      id: 'manifest',
      catalog_version: 'secret-ver',
      etag: '"secret-etag"',
      manifest_json: JSON.stringify({ site: { url: 'http://localhost:8788', slug: 'interno' } }),
    });

    const res = await handleGetManifest(new Request('https://site.local/api/catalog/manifest'), env);
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(Object.keys(json).sort()).toEqual([
      'checkout_mode',
      'connected',
      'currency',
      'locale',
      'shipping_origin_zip',
      'source',
    ]);
    expect(json.raw_manifest).toBeUndefined();
    expect(json.site).toBeUndefined();
    expect(json.sync_mode).toBeUndefined();
    expect(json.cache_ttl_seconds).toBeUndefined();
    expect(json.catalog_version).toBeUndefined();
    expect(json.last_pulled_at).toBeUndefined();
  });

  it('minimiza GET /api/admin/auth/me anônimo e aplica rate-limit HTTP 429 após 5 tentativas inválidas', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = {
      DB: db,
      SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm',
      SITE_ADMIN_PASSWORD: 'CorrectPassword!2026',
    };

    // Anônimo em /me retorna estritamente { authenticated: false }
    const meRes = await handleAdminMe(new Request('https://site.local/api/admin/auth/me'), env);
    expect(await meRes.json()).toEqual({ authenticated: false });

    const attempt = (ip: string, password: string) =>
      handleAdminLogin(
        new Request('https://site.local/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
          body: JSON.stringify({ password }),
        }),
        env,
      );

    // 5 tentativas erradas do mesmo IP -> 401
    for (let i = 0; i < 5; i++) {
      const r = await attempt('203.0.113.10', 'errada');
      expect(r.status).toBe(401);
    }

    // 6ª tentativa bloqueada -> 429 com Retry-After
    const blocked = await attempt('203.0.113.10', 'CorrectPassword!2026');
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);

    // Outro IP consegue autenticar normalmente -> 200 e libera /me completo
    const okRes = await attempt('203.0.113.20', 'CorrectPassword!2026');
    expect(okRes.status).toBe(200);
    const cookie = okRes.headers.get('Set-Cookie')?.split(';')[0] || '';
    const meAuthRes = await handleAdminMe(
      new Request('https://site.local/api/admin/auth/me', { headers: { Cookie: cookie } }),
      env,
    );
    expect(await meAuthRes.json()).toEqual({
      authenticated: true,
      configured: true,
      encryption_configured: true,
    });
  });
});

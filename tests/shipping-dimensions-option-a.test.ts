import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  getCatalogProductByIdOrSlug,
  setCacheMeta,
  upsertCanonicalProduct,
} from '../functions/_lib/catalogStore';
import { PagesEnv } from '../functions/_lib/env';
import { saveSettingsPatch } from '../functions/_lib/settings';
import { handleAdminLogin } from '../functions/api/admin/auth/login';
import { handleAdminStatus } from '../functions/api/admin/encripta/status';
import { handleGetManifest } from '../functions/api/catalog/manifest';
import { handleShippingQuote } from '../functions/api/shipping/quote';
import {
  computeCubedWeightKg,
  formatWeightDisplay,
  isHeavyFurnitureDimensions,
  normalizeDimensionsCm,
  normalizeWeightKg,
} from '../src/lib/shippingDimensions';
import { adaptCanonicalProductToStoreProduct } from '../src/lib/productAdapter';
import { shippingService } from '../src/services/shippingService';
import type { EncriptaCanonicalProduct } from '../src/types/encripta';
import { createTestD1Database } from './helpers/mockD1';

const MASTER_KEY = 'chave-mestra-super-secreta-aes-256-gcm';
const SITE_ID = 'fa95279c-e8f6-4803-80b2-e1bd6fa931c1';

function buildProdProduct(
  overrides: Partial<EncriptaCanonicalProduct> & Pick<EncriptaCanonicalProduct, 'id' | 'slug' | 'sku' | 'name' | 'price' | 'dimensions'>,
): EncriptaCanonicalProduct {
  return {
    gtin: null,
    type: 'product',
    description: 'Peça autoral em madeira.',
    brand: 'TamborilArt',
    status: 'active',
    featured: false,
    display_order: 1,
    search_keywords: [],
    updated_at: '2026-12-23T12:00:00.000Z',
    compare_at_price: null,
    currency: 'BRL',
    in_stock: true,
    stock_qty: 5,
    category: null,
    subcategory: null,
    attributes: [],
    media: { cover_url: null, images: [], videos: [] },
    ...overrides,
  };
}

const PRAT_PAD = buildProdProduct({
  id: '89c6bc01-aa9c-4e91-9f8d-31be63824d32',
  slug: 'a-orbita-geometria-organica',
  sku: 'prat-pad',
  name: 'A Órbita — Geometria orgânica',
  price: 150,
  dimensions: {
    weight: 300,
    weight_unit: 'G',
    width: 35,
    height: 60,
    depth: 7.5,
    dimension_unit: 'CM',
    weight_kg: 0.3,
    width_cm: 35,
    height_cm: 60,
    depth_cm: 7.5,
  },
});

const PRAT_POD = buildProdProduct({
  id: 'a1b1a63f-4f70-4be3-9908-43014178bd0b',
  slug: 'prateleira-organizadora-portico-tamboril',
  sku: 'prat-pod',
  name: 'Prateleira Organizadora Pórtico — Tamboril',
  price: 120,
  dimensions: {
    weight: 300,
    weight_unit: 'G',
    width: 7,
    height: 45,
    depth: 20,
    dimension_unit: 'CM',
  },
});

const PRAT_PRIS = buildProdProduct({
  id: 'fc0e72fb-d572-4016-a64e-1d24e6cc7bc3',
  slug: 'suporte-de-parede-vertice-tamboril',
  sku: 'prat-pris',
  name: 'Suporte de Parede Vértice — Tamboril',
  price: 120,
  dimensions: {
    weight: 900,
    weight_unit: 'G',
    width: 15,
    height: 40,
    depth: 7.5,
    dimension_unit: 'CM',
  },
});

describe('Alinhamento Bilateral de Frete — Opção A (PLANO-016 / PLANO-214)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normaliza Opção A, unidades legadas (G/GR/MG e MM/M) e formata peso fielmente', () => {
    // Opção A completa
    expect(normalizeWeightKg(PRAT_PAD.dimensions)).toBe(0.3);
    expect(normalizeDimensionsCm(PRAT_PAD.dimensions)).toEqual({
      widthCm: 35,
      heightCm: 60,
      depthCm: 7.5,
      maxDimCm: 60,
    });
    expect(computeCubedWeightKg(PRAT_PAD.dimensions)).toBeCloseTo(2.625, 5);
    expect(isHeavyFurnitureDimensions(0.3, 2.625, 60)).toBe(false);
    expect(formatWeightDisplay(PRAT_PAD.dimensions)).toBe('300 g');
    expect(formatWeightDisplay(PRAT_PRIS.dimensions)).toBe('900 g');

    // Unidades sem campos *_kg / *_cm
    expect(
      normalizeWeightKg({ weight: 500, weight_unit: 'GR', width: null, height: null, depth: null, dimension_unit: 'CM' }),
    ).toBe(0.5);
    expect(
      normalizeWeightKg({ weight: 2000, weight_unit: 'MG', width: null, height: null, depth: null, dimension_unit: 'CM' }),
    ).toBe(0.002);
    expect(
      normalizeDimensionsCm({ weight: 300, weight_unit: 'G', width: 350, height: 600, depth: 75, dimension_unit: 'MM' }),
    ).toEqual({
      widthCm: 35,
      heightCm: 60,
      depthCm: 7.5,
      maxDimCm: 60,
    });
    expect(
      normalizeDimensionsCm({ weight: 300, weight_unit: 'G', width: 0.35, height: 0.6, depth: 0.075, dimension_unit: 'M' }),
    ).toEqual({
      widthCm: 35,
      heightCm: 60,
      depthCm: 7.5,
      maxDimCm: 60,
    });
    expect(
      formatWeightDisplay({ weight: 1.8, weight_unit: 'KG', width: 10, height: 10, depth: 10, dimension_unit: 'CM' }),
    ).toBe('1,8 kg');
    // Fallback quando weight é nulo mas weight_kg veio preenchido
    expect(
      formatWeightDisplay({ weight: null, weight_unit: 'KG', weight_kg: 1.2, width: null, height: null, depth: null, dimension_unit: 'CM' }),
    ).toBe('1,2 kg');
    expect(
      isHeavyFurnitureDimensions(2, 2, 100),
    ).toBe(true);
  });

  it('persiste e recupera campos weight_kg, width_cm, height_cm, depth_cm no D1 (catalogStore)', async () => {
    const db = createTestD1Database();
    await upsertCanonicalProduct(db, PRAT_PAD);
    const loaded = await getCatalogProductByIdOrSlug(db, PRAT_PAD.id);

    expect(loaded).not.toBeNull();
    expect(loaded!.dimensions).toMatchObject({
      weight: 300,
      weight_unit: 'G',
      width: 35,
      height: 60,
      depth: 7.5,
      dimension_unit: 'CM',
      weight_kg: 0.3,
      width_cm: 35,
      height_cm: 60,
      depth_cm: 7.5,
    });
  });

  it('POST /api/shipping/quote calcula corretamente os 3 produtos reais sem provedor externo (regressão contra R$ 4.180 / R$ 7.050)', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: MASTER_KEY };
    await upsertCanonicalProduct(db, PRAT_PAD);
    await upsertCanonicalProduct(db, PRAT_POD);
    await upsertCanonicalProduct(db, PRAT_PRIS);

    // 1x prat-pris (900 g, cubado 0.75 kg) para GO (76200000)
    const goRes = await handleShippingQuote(
      new Request('https://site.local/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cep: '76200-000',
          items: [{ productId: PRAT_PRIS.id, quantity: 1 }],
        }),
      }),
      env,
    );
    expect(goRes.status).toBe(200);
    const goJson = await goRes.json();
    expect(goJson.billableWeightKg).toBe(0.9);
    expect(goJson.quoteType).toBe('estimated');
    expect(goJson.quotes[0]).toMatchObject({
      serviceId: 'carrier_standard',
      price: 28,
      isSpecializedFurniture: false,
      quoteType: 'estimated',
    });
    expect(goJson.quotes[1].serviceId).toBe('pickup_at_atelier');

    // Os 3 itens juntos para SP (01001000): cubagem 2.625 + 1.05 + 0.75 = 4.425 kg
    // Base SP 42 + (4.425 - 2) * 3.5 = 42 + 8.4875 = 50.49
    const spRes = await handleShippingQuote(
      new Request('https://site.local/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cep: '01001-000',
          items: [
            { productId: PRAT_PAD.id, quantity: 1 },
            { productId: PRAT_POD.id, quantity: 1 },
            { productId: PRAT_PRIS.id, quantity: 1 },
          ],
        }),
      }),
      env,
    );
    const spJson = await spRes.json();
    expect(spJson.billableWeightKg).toBe(4.425);
    expect(spJson.quotes[0]).toMatchObject({
      serviceId: 'carrier_standard',
      price: 50.49,
      isSpecializedFurniture: false,
      quoteType: 'estimated',
    });
  });

  it('auto-descobre /v1/shipping/quote (Melhor Envio v2) e origin_zip via /v1/manifest, ordena por menor preço e preserva minimização F12', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = {
      DB: db,
      SITE_ENCRYPTION_KEY: MASTER_KEY,
      SITE_ADMIN_PASSWORD: 'StrongPassword!2026',
    };
    await upsertCanonicalProduct(db, PRAT_PRIS);

    await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'https://fpdjdjpzxaaydmscvryz.supabase.co/functions/v1/site-catalog-api',
      ENCRIPTA_SITE_ID: SITE_ID,
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_prod_like',
      ENCRIPTA_SYNC_MODE: 'push',
      SHIPPING_PROVIDER_API_URL: '',
    });

    await setCacheMeta(db, {
      id: 'manifest',
      catalog_version: 'v2-shipping',
      manifest_json: JSON.stringify({
        currency: 'BRL',
        total_products: 3,
        shipping: {
          provider: 'melhor_envio',
          enabled: true,
          environment: 'production',
          origin_zip: '76202664',
          quote_endpoint: '/v1/shipping/quote',
        },
      }),
    });

    // GET /api/catalog/manifest usa origin_zip do manifesto mantendo exatamente 6 chaves públicas
    const manifestRes = await handleGetManifest(new Request('https://site.local/api/catalog/manifest'), env);
    const manifestJson = await manifestRes.json();
    expect(Object.keys(manifestJson).sort()).toEqual([
      'checkout_mode',
      'connected',
      'currency',
      'locale',
      'shipping_origin_zip',
      'source',
    ]);
    expect(manifestJson.shipping_origin_zip).toBe('76202664');

    // Status admin reflete shipping_provider_configured = true via auto-descoberta
    const loginRes = await handleAdminLogin(
      new Request('https://site.local/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'StrongPassword!2026' }),
      }),
      env,
    );
    const cookie = loginRes.headers.get('Set-Cookie')?.split(';')[0] || '';
    const statusRes = await handleAdminStatus(
      new Request('https://site.local/api/admin/encripta/status', { headers: { Cookie: cookie } }),
      env,
    );
    const statusJson = await statusRes.json();
    expect(statusJson.shipping_provider_configured).toBe(true);

    // Captura payload enviado ao Melhor Envio via Encripta
    let capturedUrl = '';
    let capturedHeaders: Headers | null = null;
    let capturedPayload: Record<string, unknown> | null = null;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      capturedUrl = url;
      capturedHeaders = new Headers(init?.headers);
      capturedPayload = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      return new Response(
        JSON.stringify({
          ok: true,
          provider: 'melhor_envio',
          quotes: [
            {
              service_id: 'correios_sedex',
              service_name: 'SEDEX',
              carrier_name: 'Correios',
              price: 58.9,
              estimated_days_min: 2,
              estimated_days_max: 4,
              is_specialized_furniture: false,
            },
            {
              service_id: 'correios_pac',
              service_name: 'PAC',
              carrier_name: 'Correios',
              price: 29.4,
              estimated_days_min: 5,
              estimated_days_max: 8,
              is_specialized_furniture: false,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const quoteRes = await handleShippingQuote(
      new Request('https://site.local/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cep: '01310-100',
          items: [{ productId: PRAT_PRIS.id, quantity: 1 }],
        }),
      }),
      env,
    );
    const quoteJson = await quoteRes.json();

    expect(capturedUrl).toBe(
      'https://fpdjdjpzxaaydmscvryz.supabase.co/functions/v1/site-catalog-api/v1/shipping/quote',
    );
    expect(capturedHeaders?.get('X-API-Key')).toBe('enc_cat_prod_like');
    expect(capturedHeaders?.get('X-Encripta-Site-Id')).toBe(SITE_ID);
    expect(capturedPayload).toMatchObject({
      origin_zip: '76202664',
      destination_zip: '01310100',
      weight_kg: 0.9,
      cubic_weight_kg: 0.75,
      billable_weight_kg: 0.9,
      items: [
        {
          product_id: PRAT_PRIS.id,
          variant_id: null,
          quantity: 1,
          weight_kg: 0.9,
          width_cm: 15,
          height_cm: 40,
          depth_cm: 7.5,
        },
      ],
    });
    expect(quoteJson.quoteType).toBe('provider');
    expect(quoteJson.quotes.map((q: { serviceId: string }) => q.serviceId)).toEqual([
      'correios_pac',
      'correios_sedex',
      'pickup_at_atelier',
    ]);
    expect(quoteJson.quotes[0]).toMatchObject({
      price: 29.4,
      isSpecializedFurniture: false,
    });
  });

  it('fallback offline de shippingService recalcula via weight_unit mesmo se caller passar totalWeightKg bruto (900)', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new Error('offline');
    });

    const storeProduct = adaptCanonicalProductToStoreProduct(PRAT_PRIS);
    expect(storeProduct.weightKg).toBe(0.9);
    expect(storeProduct.dimensions).toMatchObject({ length: 7.5, width: 15, height: 40 });

    const quotes = await shippingService.calculateShipping('01001-000', 900, {
      originZip: '76200000',
      items: [
        {
          itemKey: `${storeProduct.id}::default`,
          product: storeProduct,
          quantity: 1,
          priceSnapshot: storeProduct.price,
          dimensions: PRAT_PRIS.dimensions,
        },
      ],
    });

    expect(quotes[0]).toMatchObject({
      serviceId: 'carrier_standard',
      price: 42,
      isSpecializedFurniture: false,
      quoteType: 'estimated',
    });
    expect(quotes[1].serviceId).toBe('pickup_at_atelier');
  });
});

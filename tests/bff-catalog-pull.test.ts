import { describe, it, expect, vi, afterEach } from 'vitest';
import { getCatalogProductByIdOrSlug, listCategories, upsertCanonicalProduct } from '../functions/_lib/catalogStore';
import { PagesEnv } from '../functions/_lib/env';
import { saveSettingsPatch } from '../functions/_lib/settings';
import { handleGetCategories } from '../functions/api/catalog/categories';
import { handleGetProducts } from '../functions/api/catalog/products/index';
import { handleGetProductByIdOrSlug } from '../functions/api/catalog/products/[idOrSlug]';
import { EncriptaCanonicalProduct } from '../src/types/encripta';
import { createTestD1Database } from './helpers/mockD1';

function sampleProduct(id: string, slug: string, name: string, price: number, opts: Partial<EncriptaCanonicalProduct> = {}): EncriptaCanonicalProduct {
  return {
    id,
    slug,
    sku: `SKU-${slug.toUpperCase()}`,
    gtin: null,
    type: 'product',
    name,
    description: `Descrição ${name}`,
    brand: 'TamborilArt',
    status: 'active',
    featured: false,
    display_order: 1,
    search_keywords: ['cerrado'],
    updated_at: '2026-12-15T12:00:00.000Z',
    price,
    compare_at_price: null,
    currency: 'BRL',
    in_stock: true,
    stock_qty: 3,
    category: { id: 'cat-1', name: 'Aparadores', slug: 'aparadores-criados' },
    subcategory: null,
    attributes: [],
    dimensions: { weight: 10, weight_unit: 'KG', width: 40, height: 70, depth: 100, dimension_unit: 'CM' },
    media: { cover_url: 'https://cdn.example.com/foto.jpg', images: [], videos: [] },
    ...opts,
  };
}

describe('BFF Pull API (/api/catalog/*) com If-None-Match / 304 e filtros', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('envia X-API-Key, salva ETag, reenvia If-None-Match e trata 304 Not Modified sem sobrescrever D1', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm' };

    await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'https://mock.supabase.co/functions/v1/site-catalog-api',
      ENCRIPTA_SITE_ID: '11111111-1111-4111-8111-111111111111',
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_mock_key_01',
      ENCRIPTA_SYNC_MODE: 'pull',
    });

    const p1 = sampleProduct('p1', 'banco-ipe', 'Banco Ipê', 1500, { featured: true });
    const p2 = sampleProduct('p2', 'centro-mesa-tamboril', 'Centro de Mesa Tamboril', 650, {
      category: { id: 'cat-2', name: 'Decorações', slug: 'decoracoes-madeira-pequeno' },
      in_stock: false,
    });

    let callCount = 0;
    const seenHeaders: Array<{ apiKey: string | null; ifNoneMatch: string | null }> = [];

    vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
      callCount++;
      const headers = new Headers(init?.headers);
      seenHeaders.push({
        apiKey: headers.get('X-API-Key'),
        ifNoneMatch: headers.get('If-None-Match'),
      });

      if (callCount === 1) {
        return new Response(
          JSON.stringify({
            catalog_version: 'v42',
            items: [p1, p2],
            pagination: { page: 1, total_pages: 1, total: 2 },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json', ETag: '"etag-v42"' },
          },
        );
      }

      return new Response(null, {
        status: 304,
        headers: { ETag: '"etag-v42"' },
      });
    });

    // 1ª chamada: busca tudo e grava ETag
    const res1 = await handleGetProducts(
      new Request('https://site.local/api/catalog/products?sort=price_asc'),
      env,
    );
    expect(res1.status).toBe(200);
    const json1 = await res1.json();
    expect(json1.source).toBe('encripta');
    expect(json1.not_modified).toBe(false);
    expect(json1.items.map((i: { slug: string }) => i.slug)).toEqual(['centro-mesa-tamboril', 'banco-ipe']);
    expect(seenHeaders[0].apiKey).toBe('enc_cat_mock_key_01');
    expect(seenHeaders[0].ifNoneMatch).toBeNull();

    // 2ª chamada em modo pull: envia If-None-Match = "etag-v42" e recebe 304 Not Modified
    const res2 = await handleGetProducts(
      new Request('https://site.local/api/catalog/products?in_stock=true&category=aparadores-criados'),
      env,
    );
    expect(res2.status).toBe(200);
    const json2 = await res2.json();
    expect(seenHeaders[1].ifNoneMatch).toBe('"etag-v42"');
    expect(json2.not_modified).toBe(true);
    expect(json2.items).toHaveLength(1);
    expect(json2.items[0].slug).toBe('banco-ipe');

    // Busca individual por SKU no D1
    const singleRes = await handleGetProductByIdOrSlug(
      new Request('https://site.local/api/catalog/products/SKU-BANCO-IPE'),
      env,
      'SKU-BANCO-IPE',
    );
    expect(singleRes.status).toBe(200);
    const singleJson = await singleRes.json();
    expect(singleJson.product.id).toBe('p1');
  });

  it('lê envelope { data } do Encripta em /v1/catalog e /v1/categories, deriva capa real e calcula product_count', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm' };

    await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'https://mock.supabase.co/functions/v1/site-catalog-api',
      ENCRIPTA_SITE_ID: '11111111-1111-4111-8111-111111111111',
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_data_key_02',
      ENCRIPTA_SYNC_MODE: 'pull',
    });

    const pEstetica = sampleProduct('p-est', 'shampoo-bomba', 'Shampoo Bomba', 39.9, {
      category: { id: 'cat-est', name: 'Estetica', slug: 'estetica' },
      subcategory: { id: 'sub-est', name: 'Estetica facial', slug: 'estetica-facial' },
      media: { cover_url: 'https://cdn.example.com/shampoo.webp', images: [], videos: [] },
    });
    const pAuto = sampleProduct('p-auto', 'cera-auto', 'Cera Automotiva', 29.9, {
      category: { id: 'cat-auto', name: 'Automotivo', slug: 'automotivo' },
      media: { cover_url: null, images: [], videos: [] },
    });

    vi.stubGlobal('fetch', async (url: string) => {
      if (url.includes('/v1/categories')) {
        return new Response(
          JSON.stringify({
            data: [
              { id: 'cat-auto', parent_id: null, name: 'Automotivo', slug: 'automotivo', product_count: 0 },
              {
                id: 'cat-est',
                parent_id: null,
                name: 'Estetica',
                slug: 'estetica',
                product_count: 0,
                image_url: 'https://cdn.example.com/explicit-estetica.webp',
              },
              { id: 'sub-est', parent_id: 'cat-est', name: 'Estetica facial', slug: 'estetica-facial', product_count: 0 },
              {
                id: 'cat-sem-prod',
                parent_id: null,
                name: 'Sem Foto',
                slug: 'sem-foto',
                product_count: 0,
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response(
        JSON.stringify({
          data: [pEstetica, pAuto],
          pagination: { page: 1, total_pages: 1, total: 2 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const prodRes = await handleGetProducts(new Request('https://site.local/api/catalog/products'), env);
    expect(prodRes.status).toBe(200);
    const prodJson = await prodRes.json();
    expect(prodJson.items).toHaveLength(2);

    const catRes = await handleGetCategories(new Request('https://site.local/api/catalog/categories'), env);
    expect(catRes.status).toBe(200);
    const catJson = await catRes.json();
    const cats = catJson.categories;

    // Estetica preserva image_url explícita e calcula product_count = 1
    const estCat = cats.find((c: { slug: string }) => c.slug === 'estetica');
    expect(estCat.image_url).toBe('https://cdn.example.com/explicit-estetica.webp');
    expect(estCat.product_count).toBe(1);
    expect(estCat.subcategories[0].image_url).toBe('https://cdn.example.com/shampoo.webp');
    expect(estCat.subcategories[0].product_count).toBe(1);

    // Automotivo tem 1 produto sem foto -> image_url = null, product_count = 1
    const autoCat = cats.find((c: { slug: string }) => c.slug === 'automotivo');
    expect(autoCat.image_url).toBeNull();
    expect(autoCat.product_count).toBe(1);

    // Categoria vazia sem produtos ativos é ocultada automaticamente na vitrine
    expect(cats.find((c: { slug: string }) => c.slug === 'sem-foto')).toBeUndefined();

    // Ao adicionar foto ao produto automotivo, listCategories deriva image_url da categoria automaticamente
    await upsertCanonicalProduct(db, {
      ...pAuto,
      updated_at: '2026-12-15T18:00:00.000Z',
      media: { cover_url: 'https://cdn.example.com/cera.webp', images: [], videos: [] },
    });
    const refreshed = await listCategories(db);
    expect(refreshed.find((c) => c.slug === 'automotivo')?.image_url).toBe('https://cdn.example.com/cera.webp');
  });

  it('executa mark-and-sweep no Pull (/v1/catalog e /v1/categories), oculta categorias órfãs e arquiva em HTTP 404', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: 'chave-mestra-super-secreta-aes-256-gcm' };

    await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'https://mock.supabase.co/functions/v1/site-catalog-api',
      ENCRIPTA_SITE_ID: '11111111-1111-4111-8111-111111111111',
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_sweep_03',
      ENCRIPTA_SYNC_MODE: 'pull',
    });

    const p1 = sampleProduct('prod-1', 'mesa-tamboril', 'Mesa Tamboril', 4500, {
      category: { id: 'cat-mesas', name: 'Mesas', slug: 'mesas' },
    });
    const p2 = sampleProduct('prod-2', 'banco-ipe', 'Banco Ipê', 1800, {
      category: { id: 'cat-bancos', name: 'Bancos', slug: 'bancos' },
    });

    let phase = 1;
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.includes('/v1/products/')) {
        return new Response(JSON.stringify({ error: 'Not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.includes('/v1/categories')) {
        const list =
          phase === 1
            ? [
                { id: 'cat-mesas', parent_id: null, name: 'Mesas', slug: 'mesas', product_count: 1 },
                { id: 'cat-bancos', parent_id: null, name: 'Bancos', slug: 'bancos', product_count: 1 },
              ]
            : phase === 2
              ? [{ id: 'cat-mesas', parent_id: null, name: 'Mesas', slug: 'mesas', product_count: 1 }]
              : [];
        return new Response(JSON.stringify({ data: list }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', ETag: `"cat-p${phase}"` },
        });
      }

      const catalogList = phase === 1 ? [p1, p2] : phase === 2 ? [p1] : [];
      return new Response(
        JSON.stringify({
          data: catalogList,
          pagination: { page: 1, total_pages: 1, total: catalogList.length },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json', ETag: `"prod-p${phase}"` },
        },
      );
    });

    // Fase 1: 2 produtos e 2 categorias ativas
    const r1 = await (await handleGetProducts(new Request('https://site.local/api/catalog/products'), env)).json();
    const c1 = await (await handleGetCategories(new Request('https://site.local/api/catalog/categories'), env)).json();
    expect(r1.items).toHaveLength(2);
    expect(c1.categories.map((c: { slug: string }) => c.slug)).toEqual(['bancos', 'mesas']);

    // Fase 2: Encripta omite prod-2 e cat-bancos -> mark-and-sweep arquiva prod-2 e oculta cat-bancos
    phase = 2;
    const r2 = await (await handleGetProducts(new Request('https://site.local/api/catalog/products'), env)).json();
    const c2 = await (await handleGetCategories(new Request('https://site.local/api/catalog/categories'), env)).json();
    expect(r2.items.map((p: { id: string }) => p.id)).toEqual(['prod-1']);
    expect(await getCatalogProductByIdOrSlug(db, 'prod-2')).toBeNull();
    expect(c2.categories.map((c: { slug: string }) => c.slug)).toEqual(['mesas']);

    // GET /api/catalog/products/:slug com HTTP 404 na Pull API -> arquiva cache local de prod-1 e devolve source='encripta'
    const res404 = await handleGetProductByIdOrSlug(
      new Request('https://site.local/api/catalog/products/mesa-tamboril'),
      env,
      'mesa-tamboril',
    );
    expect(res404.status).toBe(404);
    expect(await res404.json()).toMatchObject({ source: 'encripta', product: null });
    expect(await getCatalogProductByIdOrSlug(db, 'prod-1')).toBeNull();

    // Fase 3: Encripta retorna data: [] -> vitrine retorna arrays vazios mantendo source='encripta'
    await upsertCanonicalProduct(db, { ...p1, updated_at: '2026-12-22T00:00:00.000Z' });
    phase = 3;
    const r3 = await (await handleGetProducts(new Request('https://site.local/api/catalog/products'), env)).json();
    const c3 = await (await handleGetCategories(new Request('https://site.local/api/catalog/categories'), env)).json();
    expect(r3.source).toBe('encripta');
    expect(r3.items).toEqual([]);
    expect(c3.source).toBe('encripta');
    expect(c3.categories).toEqual([]);
  });
});

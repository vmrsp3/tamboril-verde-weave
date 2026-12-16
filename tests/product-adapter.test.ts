import { describe, it, expect } from 'vitest';
import { adaptCanonicalProductToStoreProduct } from '../src/lib/productAdapter';
import { EncriptaCanonicalProduct } from '../src/types/encripta';

describe('Canonical Product Adapter (Seção 3 + Bloco A Variações + 4 Providers Vídeo)', () => {
  it('adapta produto com grade de variações, mídia mista (youtube, vimeo, mp4, hls) e stock_qty null', () => {
    const canonical: EncriptaCanonicalProduct = {
      id: 'prod-var-1',
      slug: 'banco-organico-var',
      sku: 'TAM-BNC-VAR',
      gtin: '7891234567895',
      type: 'product',
      name: 'Banco Orgânico Esculpido',
      description: 'Banco modular com variações de acabamento.',
      brand: 'TamborilArt',
      status: 'active',
      featured: true,
      display_order: 2,
      search_keywords: ['banco', 'variação'],
      updated_at: '2026-12-15T10:00:00.000Z',
      price: 1800,
      compare_at_price: 2200,
      currency: 'BRL',
      in_stock: true,
      stock_qty: null,
      category: { id: 'cat-b', name: 'Bancos', slug: 'bancos-poltronas' },
      subcategory: { id: 'sub-b', name: 'Banquetas', slug: 'banquetas' },
      attributes: [
        { id: 'madeira', name: 'Espécie', value_name: 'Tamboril' },
        { id: 'acabamento', name: 'Acabamento', value_name: 'Cera de Abelha' },
      ],
      dimensions: { weight: 15, weight_unit: 'KG', width: 35, height: 45, depth: 50, dimension_unit: 'CM' },
      media: {
        cover_url: 'https://cdn.example.com/cover.jpg',
        images: [
          { id: 'i2', url: 'https://cdn.example.com/side.jpg', order: 2, is_cover: false },
          { id: 'i1', url: 'https://cdn.example.com/cover.jpg', order: 1, is_cover: true },
        ],
        videos: [
          { id: 'v4', provider: 'hls', url: 'https://cdn.example.com/stream.m3u8', order: 4 },
          { id: 'v1', provider: 'youtube', url: 'https://youtu.be/abc', embed_url: 'https://www.youtube.com/embed/abc', thumbnail_url: 'https://img.youtube.com/vi/abc/hqdefault.jpg', title: 'Tour 360', order: 1 },
          { id: 'v2', provider: 'vimeo', url: 'https://vimeo.com/123', embed_url: 'https://player.vimeo.com/video/123', order: 2 },
          { id: 'v3', provider: 'mp4', url: 'https://cdn.example.com/clip.mp4', order: 3 },
        ],
      },
      has_variants: true,
      options: [{ id: 'cor', name: 'Cor', values: ['Natural', 'Ebanizado'] }],
      variants: [
        {
          variant_id: 'v-nat',
          sku: 'TAM-BNC-NAT',
          gtin: '7891234567896',
          title: 'Natural',
          option_values: { Cor: 'Natural' },
          price: 1800,
          compare_at_price: 2200,
          in_stock: true,
          stock_qty: 4,
          image_url: 'https://cdn.example.com/nat.jpg',
          dimensions: { weight: 15, weight_unit: 'KG', width: 35, height: 45, depth: 50, dimension_unit: 'CM' },
          is_default: true,
          status: 'active',
        },
        {
          variant_id: 'v-eba',
          sku: 'TAM-BNC-EBA',
          gtin: null,
          title: 'Ebanizado',
          option_values: { Cor: 'Ebanizado' },
          price: 1950,
          compare_at_price: null,
          in_stock: false,
          stock_qty: 0,
          image_url: 'https://cdn.example.com/eba.jpg',
          is_default: false,
          status: 'active',
        },
      ],
    };

    const adapted = adaptCanonicalProductToStoreProduct(canonical);

    expect(adapted.id).toBe('prod-var-1');
    expect(adapted.woodType).toBe('Tamboril');
    expect(adapted.finish).toBe('Cera de Abelha');
    expect(adapted.compareAtPrice).toBe(2200);
    expect(adapted.stockQty).toBeNull();
    expect(adapted.hasVariants).toBe(true);
    expect(adapted.variants).toHaveLength(2);
    expect(adapted.images[0]).toBe('https://cdn.example.com/cover.jpg');
    expect(adapted.hasRealImage).toBe(true);
    expect(adapted.media?.videos.map((v) => v.provider)).toEqual(['youtube', 'vimeo', 'mp4', 'hls']);
  });

  it('não repete /og-logo.jpg nem fabrica atributos de madeira quando produto chega sem mídia ou dimensões', () => {
    const emptyProduct: EncriptaCanonicalProduct = {
      id: 'prod-empty-media',
      slug: 'shampoo-bomba-khals',
      sku: 'SHP-01',
      gtin: null,
      type: 'product',
      name: 'Shampoo Bomba Khals',
      description: 'Cuidado capilar.',
      brand: null,
      status: 'active',
      featured: false,
      display_order: 0,
      search_keywords: [],
      updated_at: '2026-12-15T12:00:00.000Z',
      price: 39.9,
      compare_at_price: null,
      currency: 'BRL',
      in_stock: true,
      stock_qty: 10,
      category: { id: 'cat-est', name: 'Estetica', slug: 'estetica' },
      subcategory: null,
      attributes: [],
      dimensions: { weight: null, weight_unit: 'KG', width: null, height: null, depth: null, dimension_unit: 'CM' },
      media: { cover_url: null, images: [], videos: [] },
    };

    const adapted = adaptCanonicalProductToStoreProduct(emptyProduct);
    expect(adapted.featuredImage).toBe('');
    expect(adapted.images).toEqual([]);
    expect(adapted.hasRealImage).toBe(false);
    expect(adapted.woodType).toBe('Estetica');
    expect(adapted.woodOrigin).toBe('');
    expect(adapted.finish).toBe('');
    expect(adapted.hasCertificate).toBe(false);
    expect(adapted.dimensions).toEqual({ length: 0, width: 0, height: 0 });
  });

  it('herda image_url da variante padrão quando media principal vem vazia', () => {
    const variantImgProduct: EncriptaCanonicalProduct = {
      id: 'prod-var-img',
      slug: 'cera-polibrilhox',
      sku: 'CER-01',
      gtin: null,
      type: 'product',
      name: 'Cera Mágica PolibrilhoX',
      description: null,
      brand: 'PolibrilhoX',
      status: 'active',
      featured: false,
      display_order: 0,
      search_keywords: [],
      updated_at: '2026-12-15T12:00:00.000Z',
      price: 16,
      compare_at_price: null,
      currency: 'BRL',
      in_stock: true,
      stock_qty: null,
      category: { id: 'cat-auto', name: 'Automotivo', slug: 'automotivo' },
      subcategory: null,
      attributes: [],
      dimensions: { weight: null, weight_unit: 'KG', width: null, height: null, depth: null, dimension_unit: 'CM' },
      media: { cover_url: null, images: [], videos: [] },
      has_variants: true,
      options: [{ id: 'vol', name: 'Volume', values: ['500ml'] }],
      variants: [
        {
          variant_id: 'v-500',
          sku: 'CER-500',
          gtin: null,
          title: '500ml',
          option_values: { Volume: '500ml' },
          price: 16,
          compare_at_price: null,
          in_stock: true,
          stock_qty: 5,
          image_url: 'https://cdn.example.com/cera-500ml.webp',
          is_default: true,
          status: 'active',
        },
      ],
    };

    const adapted = adaptCanonicalProductToStoreProduct(variantImgProduct);
    expect(adapted.hasRealImage).toBe(true);
    expect(adapted.featuredImage).toBe('https://cdn.example.com/cera-500ml.webp');
    expect(adapted.images).toEqual(['https://cdn.example.com/cera-500ml.webp']);
  });
});

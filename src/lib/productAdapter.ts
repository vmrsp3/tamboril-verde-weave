import {
  CouponValidateResponse,
  EncriptaCanonicalProduct,
  EncriptaDimensions,
  EncriptaMediaImage,
  EncriptaProductMedia,
  EncriptaProductVariant,
} from '@/types/encripta';
import { Product } from '@/types/product';

export function formatCouponRefusalMessage(resp: CouponValidateResponse): string {
  switch (resp.reason) {
    case 'expired':
      return 'Este cupom está expirado.';
    case 'not_started':
      return 'Esta promoção ainda não foi iniciada.';
    case 'inactive':
      return 'Este cupom não está ativo no momento.';
    case 'limit_reached':
      return 'Este cupom atingiu o limite máximo de utilizações.';
    case 'min_order_value':
      return resp.min_order_value
        ? `Pedido mínimo de R$ ${resp.min_order_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} para usar este cupom.`
        : 'O valor do carrinho não atingiu o mínimo exigido para este cupom.';
    case 'scope_mismatch':
      return 'Este cupom não é válido para os produtos selecionados na sacola.';
    case 'not_found':
    default:
      return 'Cupom não encontrado ou inválido.';
  }
}

function findAttributeValue(
  attributes: EncriptaCanonicalProduct['attributes'],
  matchers: string[],
): string | undefined {
  if (!Array.isArray(attributes)) return undefined;
  for (const attr of attributes) {
    const idLower = (attr.id || '').toLowerCase();
    const nameLower = (attr.name || '').toLowerCase();
    if (matchers.some((m) => idLower.includes(m) || nameLower.includes(m))) {
      if (attr.value_name?.trim()) return attr.value_name.trim();
    }
  }
  return undefined;
}

function normalizeImages(
  media?: EncriptaProductMedia | null,
  variants?: EncriptaProductVariant[],
): { featured: string; gallery: string[]; hasRealImage: boolean } {
  const images = Array.isArray(media?.images) ? [...media.images] : [];
  images.sort((a: EncriptaMediaImage, b: EncriptaMediaImage) => {
    if (a.is_cover && !b.is_cover) return -1;
    if (!a.is_cover && b.is_cover) return 1;
    return (a.order ?? 0) - (b.order ?? 0);
  });

  const urls = images.map((img) => img.url?.trim()).filter((u): u is string => Boolean(u));
  const coverUrl = media?.cover_url?.trim() || '';

  if (coverUrl && !urls.includes(coverUrl)) {
    urls.unshift(coverUrl);
  }

  // Fallback para imagem de variante antes de assumir produto sem foto
  if (urls.length === 0 && Array.isArray(variants) && variants.length > 0) {
    const sortedVariants = [...variants].sort((a, b) => (a.is_default ? -1 : b.is_default ? 1 : 0));
    for (const v of sortedVariants) {
      const vImg = v.image_url?.trim();
      if (vImg && !urls.includes(vImg)) {
        urls.push(vImg);
      }
    }
  }

  const featured = coverUrl || urls[0] || '';
  return {
    featured,
    gallery: urls,
    hasRealImage: Boolean(featured),
  };
}

export function adaptCanonicalProductToStoreProduct(canonical: EncriptaCanonicalProduct): Product {
  const variants: EncriptaProductVariant[] = Array.isArray(canonical.variants)
    ? canonical.variants.filter((v) => !v.status || v.status === 'active')
    : [];
  const hasVariants = Boolean(canonical.has_variants || variants.length > 0);
  const { featured, gallery, hasRealImage } = normalizeImages(canonical.media, variants);

  const dims: EncriptaDimensions = canonical.dimensions || {
    weight: null,
    weight_unit: 'KG',
    width: null,
    height: null,
    depth: null,
    dimension_unit: 'CM',
  };

  const weightKg = typeof dims.weight === 'number' && dims.weight > 0
    ? dims.weight_unit?.toUpperCase() === 'G'
      ? dims.weight / 1000
      : dims.weight
    : 1;

  const lengthCm = typeof dims.depth === 'number' && dims.depth > 0 ? dims.depth : 0;
  const widthCm = typeof dims.width === 'number' && dims.width > 0 ? dims.width : 0;
  const heightCm = typeof dims.height === 'number' && dims.height > 0 ? dims.height : 0;

  const woodType =
    findAttributeValue(canonical.attributes, ['madeira', 'wood', 'especie', 'espécie', 'material']) ||
    canonical.brand?.trim() ||
    canonical.category?.name?.trim() ||
    '';

  const woodOrigin =
    findAttributeValue(canonical.attributes, ['origem', 'procedencia', 'procedência', 'origin']) || '';

  const finish = findAttributeValue(canonical.attributes, ['acabamento', 'finish']) || '';

  const serialNumber =
    findAttributeValue(canonical.attributes, ['serie', 'série', 'serial']) || undefined;

  const uniqueFlag = Boolean(
    findAttributeValue(canonical.attributes, ['exclusiv', 'unica', 'única'])?.toLowerCase().includes('sim') ||
      canonical.search_keywords?.some((kw) => kw.toLowerCase().includes('exemplar único')),
  );

  const hasCertificate = Boolean(
    findAttributeValue(canonical.attributes, ['certificad', 'autenticidade'])?.toLowerCase().includes('sim'),
  );

  const compareAt =
    typeof canonical.compare_at_price === 'number' && canonical.compare_at_price > canonical.price
      ? canonical.compare_at_price
      : undefined;

  return {
    id: canonical.id,
    sku: canonical.sku || canonical.id.slice(0, 8).toUpperCase(),
    name: canonical.name,
    slug: canonical.slug,
    category: canonical.category?.slug || 'colecao',
    price: Number(canonical.price ?? 0),
    originalPrice: compareAt,
    compareAtPrice: compareAt ?? null,
    currency: canonical.currency || 'BRL',
    installmentPrice:
      canonical.price > 0
        ? {
            installments: Math.min(10, Math.max(2, canonical.price >= 1000 ? 10 : 6)),
            amount: Number((canonical.price / Math.min(10, Math.max(2, canonical.price >= 1000 ? 10 : 6))).toFixed(2)),
            withoutInterest: true,
          }
        : undefined,

    gtin: canonical.gtin ?? null,
    type: canonical.type || 'product',
    brand: canonical.brand ?? null,
    status: canonical.status || 'active',
    displayOrder: canonical.display_order ?? 0,
    searchKeywords: Array.isArray(canonical.search_keywords) ? canonical.search_keywords : [],
    updatedAt: canonical.updated_at,
    inStock: Boolean(canonical.in_stock),
    stockQty: canonical.stock_qty ?? null,
    categoryObj: canonical.category ?? null,
    subcategoryObj: canonical.subcategory ?? null,
    attributes: Array.isArray(canonical.attributes) ? canonical.attributes : [],
    canonicalDimensions: dims,
    media: {
      cover_url: canonical.media?.cover_url ?? (featured || null),
      images: Array.isArray(canonical.media?.images) ? canonical.media.images : [],
      videos: Array.isArray(canonical.media?.videos) ? [...canonical.media.videos].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) : [],
    },
    hasRealImage,
    source: 'encripta',

    hasVariants,
    options: Array.isArray(canonical.options) ? canonical.options : [],
    variants,

    woodType,
    woodOrigin,
    finish,
    dimensions: {
      length: lengthCm,
      width: widthCm,
      height: heightCm,
    },
    weightKg,

    isUnique: uniqueFlag,
    serialNumber,
    hasCertificate,
    availability: canonical.in_stock ? 'in_stock' : 'sold',
    images: gallery,
    featuredImage: featured,
    description: canonical.description || '',
    storytelling: canonical.description || '',
    isFeatured: Boolean(canonical.featured),
  };
}

export function adaptLocalProductToCanonicalDefaults(local: Product): Product {
  const images = local.images?.length ? local.images : local.featuredImage ? [local.featuredImage] : [];
  return {
    ...local,
    type: local.type || 'product',
    brand: local.brand || 'TamborilArt',
    status: local.status || 'active',
    currency: local.currency || 'BRL',
    compareAtPrice: local.compareAtPrice ?? local.originalPrice ?? null,
    inStock: local.inStock ?? local.availability !== 'sold',
    stockQty: local.stockQty ?? (local.isUnique ? 1 : null),
    hasRealImage: Boolean(local.featuredImage),
    source: 'local',
    searchKeywords: local.searchKeywords || [local.woodType, local.sku, local.serialNumber || ''].filter(Boolean),
    canonicalDimensions: local.canonicalDimensions || {
      weight: local.weightKg,
      weight_unit: 'KG',
      width: local.dimensions.width,
      height: local.dimensions.height,
      depth: local.dimensions.length,
      dimension_unit: 'CM',
    },
    media: local.media || {
      cover_url: local.featuredImage,
      images: images.map((url, idx) => ({
        id: `${local.id}-img-${idx}`,
        url,
        order: idx,
        is_cover: idx === 0,
      })),
      videos: [],
    },
    hasVariants: local.hasVariants ?? false,
    options: local.options ?? [],
    variants: local.variants ?? [],
  };
}

export function formatStoreCurrency(value: number, currency = 'BRL', locale = 'pt-BR'): string {
  try {
    return value.toLocaleString(locale, { style: 'currency', currency });
  } catch {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}

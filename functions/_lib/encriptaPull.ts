import {
  EncriptaCanonicalProduct,
  EncriptaCategoryItem,
  EncriptaSettingsMap,
} from '../../src/types/encripta';
import {
  getCacheMeta,
  isProductHiddenOrDeleted,
  reconcileMissingCategories,
  reconcileMissingProducts,
  setCacheMeta,
  softDeleteProductByIdentifier,
  upsertCanonicalProduct,
  upsertCanonicalProductsBatch,
  upsertCategories,
} from './catalogStore';

export function isPullConfigured(settings: EncriptaSettingsMap): boolean {
  return Boolean(settings.ENCRIPTA_API_BASE_URL && settings.ENCRIPTA_CATALOG_API_KEY);
}

export function isCacheFresh(lastPulledAt: string | null | undefined, ttlSecondsStr: string): boolean {
  if (!lastPulledAt) return false;
  const ttlSec = Math.max(10, Number(ttlSecondsStr) || 120);
  const pulledMs = Date.parse(lastPulledAt);
  if (!Number.isFinite(pulledMs)) return false;
  return Date.now() - pulledMs < ttlSec * 1000;
}

export interface PullFetchResult<T> {
  ok: boolean;
  status: number;
  notModified: boolean;
  etag: string | null;
  data?: T;
  error?: string;
}

export async function fetchEncriptaPull<T>(
  settings: EncriptaSettingsMap,
  path: string,
  options: { etag?: string | null; queryParams?: Record<string, string | number | boolean | undefined> } = {},
): Promise<PullFetchResult<T>> {
  const baseUrl = settings.ENCRIPTA_API_BASE_URL.replace(/\/+$/, '');
  const apiKey = settings.ENCRIPTA_CATALOG_API_KEY;
  if (!baseUrl || !apiKey) {
    return { ok: false, status: 0, notModified: false, etag: null, error: 'Pull API não configurada.' };
  }

  const url = new URL(`${baseUrl}${path.startsWith('/') ? path : `/${path}`}`);
  if (options.queryParams) {
    for (const [k, v] of Object.entries(options.queryParams)) {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    }
  }

  const headers: Record<string, string> = {
    'X-API-Key': apiKey,
    Accept: 'application/json',
  };
  if (options.etag) {
    headers['If-None-Match'] = options.etag;
  }

  const response = await fetch(url.toString(), { method: 'GET', headers });
  const respEtag = response.headers.get('ETag');

  if (response.status === 304) {
    return { ok: true, status: 304, notModified: true, etag: respEtag || options.etag || null };
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    return {
      ok: false,
      status: response.status,
      notModified: false,
      etag: respEtag,
      error: errText || `HTTP ${response.status}`,
    };
  }

  const data = (await response.json()) as T;
  return { ok: true, status: response.status, notModified: false, etag: respEtag, data };
}

export async function syncManifestFromEncripta(
  db: D1Database,
  settings: EncriptaSettingsMap,
  force = false,
): Promise<{
  notModified: boolean;
  manifest: Record<string, unknown> | null;
  error?: string;
}> {
  if (!isPullConfigured(settings)) {
    return { notModified: false, manifest: null };
  }

  const cached = await getCacheMeta(db, 'manifest');
  if (!force && isCacheFresh(cached?.last_pulled_at, settings.ENCRIPTA_CACHE_TTL_SECONDS) && cached?.manifest_json) {
    return { notModified: true, manifest: JSON.parse(cached.manifest_json) };
  }

  const result = await fetchEncriptaPull<Record<string, unknown>>(settings, '/v1/manifest', {
    etag: force ? null : cached?.etag,
  });

  if (!result.ok) {
    return {
      notModified: false,
      manifest: cached?.manifest_json ? JSON.parse(cached.manifest_json) : null,
      error: result.error,
    };
  }

  const nowIso = new Date().toISOString();
  if (result.notModified) {
    await setCacheMeta(db, {
      id: 'manifest',
      etag: result.etag,
      last_pulled_at: nowIso,
    });
    return {
      notModified: true,
      manifest: cached?.manifest_json ? JSON.parse(cached.manifest_json) : null,
    };
  }

  const catalogVersion =
    typeof result.data?.catalog_version === 'string' ? result.data.catalog_version : null;

  await setCacheMeta(db, {
    id: 'manifest',
    catalog_version: catalogVersion,
    etag: result.etag,
    last_pulled_at: nowIso,
    manifest_json: JSON.stringify(result.data || {}),
  });

  return { notModified: false, manifest: result.data || {} };
}

export async function syncCategoriesFromEncripta(
  db: D1Database,
  settings: EncriptaSettingsMap,
  force = false,
): Promise<{ synced: boolean; notModified: boolean; prunedCount: number; error?: string }> {
  if (!isPullConfigured(settings)) {
    return { synced: false, notModified: false, prunedCount: 0 };
  }

  const cached = await getCacheMeta(db, 'categories');
  if (!force && isCacheFresh(cached?.last_pulled_at, settings.ENCRIPTA_CACHE_TTL_SECONDS)) {
    return { synced: true, notModified: true, prunedCount: 0 };
  }

  const result = await fetchEncriptaPull<
    | { data?: EncriptaCategoryItem[]; categories?: EncriptaCategoryItem[]; items?: EncriptaCategoryItem[] }
    | EncriptaCategoryItem[]
  >(settings, '/v1/categories', { etag: force ? null : cached?.etag });

  if (!result.ok) {
    return { synced: false, notModified: false, prunedCount: 0, error: result.error };
  }

  const nowIso = new Date().toISOString();
  if (result.notModified) {
    await setCacheMeta(db, { id: 'categories', etag: result.etag, last_pulled_at: nowIso });
    return { synced: true, notModified: true, prunedCount: 0 };
  }

  const list = Array.isArray(result.data)
    ? result.data
    : result.data?.data || result.data?.categories || result.data?.items || [];

  const activeCatIds = await upsertCategories(db, list, nowIso);
  const prunedCount = await reconcileMissingCategories(db, activeCatIds, nowIso);
  await setCacheMeta(db, { id: 'categories', etag: result.etag, last_pulled_at: nowIso });
  return { synced: true, notModified: false, prunedCount };
}

export async function syncCatalogFromEncripta(
  db: D1Database,
  settings: EncriptaSettingsMap,
  forceOrOptions: boolean | { force?: boolean; bypassTtl?: boolean } = false,
): Promise<{
  synced: boolean;
  notModified: boolean;
  appliedCount: number;
  skippedStaleCount: number;
  prunedCount: number;
  error?: string;
}> {
  if (!isPullConfigured(settings)) {
    return { synced: false, notModified: false, appliedCount: 0, skippedStaleCount: 0, prunedCount: 0 };
  }

  const force = typeof forceOrOptions === 'boolean' ? forceOrOptions : Boolean(forceOrOptions.force);
  const bypassTtl =
    force || (typeof forceOrOptions === 'object' && Boolean(forceOrOptions.bypassTtl));

  const cached = await getCacheMeta(db, 'catalog');
  if (!bypassTtl && isCacheFresh(cached?.last_pulled_at, settings.ENCRIPTA_CACHE_TTL_SECONDS)) {
    return { synced: true, notModified: true, appliedCount: 0, skippedStaleCount: 0, prunedCount: 0 };
  }

  interface PullCatalogPage {
    data?: EncriptaCanonicalProduct[];
    items?: EncriptaCanonicalProduct[];
    products?: EncriptaCanonicalProduct[];
    pagination?: { page?: number; total_pages?: number; total?: number };
    catalog_version?: string;
  }

  let page = 1;
  let totalPages = 1;
  let appliedTotal = 0;
  let skippedTotal = 0;
  let firstEtag: string | null = cached?.etag ?? null;
  let catalogVersion: string | null = cached?.catalog_version ?? null;
  const seenActiveProductIds: string[] = [];
  const nowIso = new Date().toISOString();

  do {
    const result = await fetchEncriptaPull<PullCatalogPage>(settings, '/v1/catalog', {
      etag: page === 1 && !force ? cached?.etag : null,
      queryParams: { page, limit: 100 },
    });

    if (!result.ok) {
      return {
        synced: false,
        notModified: false,
        appliedCount: appliedTotal,
        skippedStaleCount: skippedTotal,
        prunedCount: 0,
        error: result.error,
      };
    }

    if (page === 1 && result.notModified) {
      await setCacheMeta(db, {
        id: 'catalog',
        etag: result.etag,
        last_pulled_at: nowIso,
      });
      return { synced: true, notModified: true, appliedCount: 0, skippedStaleCount: 0, prunedCount: 0 };
    }

    if (page === 1) {
      firstEtag = result.etag;
    }
    if (result.data?.catalog_version) {
      catalogVersion = result.data.catalog_version;
    }

    const items = result.data?.data || result.data?.items || result.data?.products || [];
    if (items.length > 0) {
      for (const item of items) {
        if (item?.id && !isProductHiddenOrDeleted(item)) {
          seenActiveProductIds.push(item.id);
        }
      }
      const batchRes = await upsertCanonicalProductsBatch(db, items, nowIso);
      appliedTotal += batchRes.applied;
      skippedTotal += batchRes.skippedStale;
    }

    totalPages = Math.max(1, Number(result.data?.pagination?.total_pages ?? 1));
    page++;
  } while (page <= totalPages && page <= 50);

  // Reconciliação mark-and-sweep somente após todas as páginas concluírem sem erro
  const prunedCount = await reconcileMissingProducts(db, seenActiveProductIds, nowIso);

  await setCacheMeta(db, {
    id: 'catalog',
    catalog_version: catalogVersion,
    etag: firstEtag,
    last_pulled_at: nowIso,
  });

  return {
    synced: true,
    notModified: false,
    appliedCount: appliedTotal,
    skippedStaleCount: skippedTotal,
    prunedCount,
  };
}

export async function pullSingleProductFromEncripta(
  db: D1Database,
  settings: EncriptaSettingsMap,
  idOrSlug: string,
): Promise<EncriptaCanonicalProduct | null> {
  if (!isPullConfigured(settings)) return null;

  const res = await fetchEncriptaPull<
    | { data?: EncriptaCanonicalProduct; product?: EncriptaCanonicalProduct }
    | EncriptaCanonicalProduct
  >(settings, `/v1/products/${encodeURIComponent(idOrSlug)}`);

  if (!res.ok) {
    if (res.status === 404) {
      await softDeleteProductByIdentifier(db, idOrSlug);
    }
    return null;
  }

  if (!res.data) return null;
  const raw = res.data;
  const product =
    raw && typeof raw === 'object' && 'data' in raw && raw.data
      ? raw.data
      : raw && typeof raw === 'object' && 'product' in raw && raw.product
        ? raw.product
        : (raw as EncriptaCanonicalProduct);
  if (!product || !product.id) return null;

  await upsertCanonicalProduct(db, product);
  if (isProductHiddenOrDeleted(product)) {
    return null;
  }
  return product;
}

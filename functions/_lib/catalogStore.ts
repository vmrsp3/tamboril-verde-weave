import {
  CatalogCacheMeta,
  CatalogSortOption,
  EncriptaAttribute,
  EncriptaCanonicalProduct,
  EncriptaCategoryItem,
  EncriptaCategoryRef,
  EncriptaDimensions,
  EncriptaProductMedia,
  EncriptaProductOption,
  EncriptaProductVariant,
  WebhookInboxLogEntry,
} from '../../src/types/encripta';

interface CatalogProductRow {
  encripta_product_id: string;
  slug: string;
  sku: string | null;
  gtin: string | null;
  type: string;
  name: string;
  description: string | null;
  brand: string | null;
  status: string;
  featured: number;
  display_order: number;
  search_keywords_json: string;
  price: number;
  compare_at_price: number | null;
  currency: string;
  in_stock: number;
  stock_qty: number | null;
  category_id: string | null;
  category_slug: string | null;
  category_json: string | null;
  subcategory_id: string | null;
  subcategory_slug: string | null;
  subcategory_json: string | null;
  attributes_json: string;
  dimensions_json: string | null;
  media_json: string;
  has_variants: number;
  options_json: string;
  variants_json: string;
  source_updated_at: string;
  deleted_at: string | null;
  last_synced_at: string;
}

interface CatalogCategoryRow {
  encripta_category_id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  product_count: number;
  image_url: string | null;
  description: string | null;
  is_active: number;
  deleted_at: string | null;
  updated_at: string;
}

export function isProductHiddenOrDeleted(product: EncriptaCanonicalProduct): boolean {
  if (product.deleted_at) return true;
  if (product.visible === false) return true;
  if (product.is_visible === false) return true;
  if (product.published === false) return true;
  if (product.is_active === false) return true;
  const status = (product.status || 'active').trim().toLowerCase();
  return status !== 'active';
}

export function isCategoryHiddenOrDeleted(cat: EncriptaCategoryItem | EncriptaCategoryRef): boolean {
  if (cat.deleted_at) return true;
  if (cat.is_active === false) return true;
  if (cat.visible === false) return true;
  if (cat.status && cat.status.trim().toLowerCase() !== 'active') return true;
  return false;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DEFAULT_DIMENSIONS: EncriptaDimensions = {
  weight: null,
  weight_unit: 'KG',
  width: null,
  height: null,
  depth: null,
  dimension_unit: 'CM',
};

const DEFAULT_MEDIA: EncriptaProductMedia = {
  cover_url: null,
  images: [],
  videos: [],
};

export function rowToCanonicalProduct(row: CatalogProductRow): EncriptaCanonicalProduct {
  return {
    id: row.encripta_product_id,
    slug: row.slug,
    sku: row.sku,
    gtin: row.gtin,
    type: row.type,
    name: row.name,
    description: row.description,
    brand: row.brand,
    status: row.status,
    featured: row.featured === 1,
    display_order: row.display_order,
    search_keywords: safeJsonParse<string[]>(row.search_keywords_json, []),
    updated_at: row.source_updated_at,
    price: row.price,
    compare_at_price: row.compare_at_price,
    currency: row.currency,
    in_stock: row.in_stock === 1,
    stock_qty: row.stock_qty,
    category: safeJsonParse<EncriptaCategoryRef | null>(row.category_json, null),
    subcategory: safeJsonParse<EncriptaCategoryRef | null>(row.subcategory_json, null),
    attributes: safeJsonParse<EncriptaAttribute[]>(row.attributes_json, []),
    dimensions: safeJsonParse<EncriptaDimensions>(row.dimensions_json, DEFAULT_DIMENSIONS),
    media: safeJsonParse<EncriptaProductMedia>(row.media_json, DEFAULT_MEDIA),
    has_variants: row.has_variants === 1,
    options: safeJsonParse<EncriptaProductOption[]>(row.options_json, []),
    variants: safeJsonParse<EncriptaProductVariant[]>(row.variants_json, []),
  };
}

function isPayloadNewerOrEqual(incomingIso: string | undefined, existingIso: string | undefined): boolean {
  if (!existingIso) return true;
  if (!incomingIso) return true;
  const incomingMs = Date.parse(incomingIso);
  const existingMs = Date.parse(existingIso);
  if (Number.isFinite(incomingMs) && Number.isFinite(existingMs)) {
    return incomingMs >= existingMs;
  }
  return incomingIso >= existingIso;
}

async function ensureCategoryRef(
  db: D1Database,
  ref: EncriptaCategoryRef | null | undefined,
  parentId: string | null,
  nowIso: string,
): Promise<void> {
  if (!ref || !ref.id || !ref.slug || isCategoryHiddenOrDeleted(ref)) return;
  await db
    .prepare(
      `INSERT INTO catalog_categories (encripta_category_id, parent_id, name, slug, product_count, image_url, description, is_active, deleted_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, 0, ?5, ?6, 1, NULL, ?7)
       ON CONFLICT(encripta_category_id) DO UPDATE SET
         parent_id = COALESCE(excluded.parent_id, catalog_categories.parent_id),
         name = excluded.name,
         slug = excluded.slug,
         image_url = COALESCE(excluded.image_url, catalog_categories.image_url),
         description = COALESCE(excluded.description, catalog_categories.description),
         is_active = 1,
         deleted_at = NULL,
         updated_at = excluded.updated_at`,
    )
    .bind(ref.id, parentId, ref.name, ref.slug, ref.image_url ?? null, ref.description ?? null, nowIso)
    .run();
}

export async function upsertCanonicalProduct(
  db: D1Database,
  product: EncriptaCanonicalProduct,
  nowIso = new Date().toISOString(),
): Promise<{ applied: boolean; reason?: 'stale_event' }> {
  const existing = await db
    .prepare('SELECT source_updated_at FROM catalog_products WHERE encripta_product_id = ?1')
    .bind(product.id)
    .first<{ source_updated_at: string }>();

  const incomingUpdatedAt = product.updated_at || nowIso;
  if (existing && !isPayloadNewerOrEqual(incomingUpdatedAt, existing.source_updated_at)) {
    return { applied: false, reason: 'stale_event' };
  }

  const hidden = isProductHiddenOrDeleted(product);
  const rawStatus = (product.status || 'active').trim().toLowerCase();
  const effectiveStatus = hidden ? (rawStatus !== 'active' ? rawStatus : 'hidden') : 'active';
  const effectiveDeletedAt = hidden ? product.deleted_at || incomingUpdatedAt : null;

  const normalizedMedia: EncriptaProductMedia = product.media || DEFAULT_MEDIA;
  const normalizedDims: EncriptaDimensions = {
    weight: product.dimensions?.weight ?? null,
    weight_unit: product.dimensions?.weight_unit || 'KG',
    width: product.dimensions?.width ?? null,
    height: product.dimensions?.height ?? null,
    depth: product.dimensions?.depth ?? null,
    dimension_unit: product.dimensions?.dimension_unit || 'CM',
    ...(typeof product.dimensions?.weight_kg === 'number' && Number.isFinite(product.dimensions.weight_kg)
      ? { weight_kg: product.dimensions.weight_kg }
      : {}),
    ...(typeof product.dimensions?.width_cm === 'number' && Number.isFinite(product.dimensions.width_cm)
      ? { width_cm: product.dimensions.width_cm }
      : {}),
    ...(typeof product.dimensions?.height_cm === 'number' && Number.isFinite(product.dimensions.height_cm)
      ? { height_cm: product.dimensions.height_cm }
      : {}),
    ...(typeof product.dimensions?.depth_cm === 'number' && Number.isFinite(product.dimensions.depth_cm)
      ? { depth_cm: product.dimensions.depth_cm }
      : {}),
  };
  const hasVariants = Boolean(product.has_variants || (product.variants && product.variants.length > 0));

  await db
    .prepare(
      `INSERT INTO catalog_products (
        encripta_product_id, slug, sku, gtin, type, name, description, brand, status,
        featured, display_order, search_keywords_json, price, compare_at_price, currency,
        in_stock, stock_qty, category_id, category_slug, category_json,
        subcategory_id, subcategory_slug, subcategory_json, attributes_json,
        dimensions_json, media_json, has_variants, options_json, variants_json,
        source_updated_at, deleted_at, last_synced_at
      ) VALUES (
        ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9,
        ?10, ?11, ?12, ?13, ?14, ?15,
        ?16, ?17, ?18, ?19, ?20,
        ?21, ?22, ?23, ?24,
        ?25, ?26, ?27, ?28, ?29,
        ?30, ?31, ?32
      )
      ON CONFLICT(encripta_product_id) DO UPDATE SET
        slug = excluded.slug,
        sku = excluded.sku,
        gtin = excluded.gtin,
        type = excluded.type,
        name = excluded.name,
        description = excluded.description,
        brand = excluded.brand,
        status = excluded.status,
        featured = excluded.featured,
        display_order = excluded.display_order,
        search_keywords_json = excluded.search_keywords_json,
        price = excluded.price,
        compare_at_price = excluded.compare_at_price,
        currency = excluded.currency,
        in_stock = excluded.in_stock,
        stock_qty = excluded.stock_qty,
        category_id = excluded.category_id,
        category_slug = excluded.category_slug,
        category_json = excluded.category_json,
        subcategory_id = excluded.subcategory_id,
        subcategory_slug = excluded.subcategory_slug,
        subcategory_json = excluded.subcategory_json,
        attributes_json = excluded.attributes_json,
        dimensions_json = excluded.dimensions_json,
        media_json = excluded.media_json,
        has_variants = excluded.has_variants,
        options_json = excluded.options_json,
        variants_json = excluded.variants_json,
        source_updated_at = excluded.source_updated_at,
        deleted_at = excluded.deleted_at,
        last_synced_at = excluded.last_synced_at`,
    )
    .bind(
      product.id,
      product.slug,
      product.sku ?? null,
      product.gtin ?? null,
      product.type || 'product',
      product.name,
      product.description ?? null,
      product.brand ?? null,
      effectiveStatus,
      product.featured ? 1 : 0,
      Number.isFinite(product.display_order) ? product.display_order : 0,
      JSON.stringify(Array.isArray(product.search_keywords) ? product.search_keywords : []),
      Number(product.price ?? 0),
      product.compare_at_price ?? null,
      product.currency || 'BRL',
      product.in_stock ? 1 : 0,
      product.stock_qty ?? null,
      product.category?.id ?? null,
      product.category?.slug ?? null,
      product.category ? JSON.stringify(product.category) : null,
      product.subcategory?.id ?? null,
      product.subcategory?.slug ?? null,
      product.subcategory ? JSON.stringify(product.subcategory) : null,
      JSON.stringify(Array.isArray(product.attributes) ? product.attributes : []),
      JSON.stringify(normalizedDims),
      JSON.stringify(normalizedMedia),
      hasVariants ? 1 : 0,
      JSON.stringify(Array.isArray(product.options) ? product.options : []),
      JSON.stringify(Array.isArray(product.variants) ? product.variants : []),
      incomingUpdatedAt,
      effectiveDeletedAt,
      nowIso,
    )
    .run();

  if (!hidden) {
    await ensureCategoryRef(db, product.category, null, nowIso);
    if (product.subcategory) {
      await ensureCategoryRef(db, product.subcategory, product.category?.id ?? null, nowIso);
    }
  }

  return { applied: true };
}

export async function upsertCanonicalProductsBatch(
  db: D1Database,
  products: EncriptaCanonicalProduct[],
  nowIso = new Date().toISOString(),
): Promise<{ applied: number; skippedStale: number }> {
  let applied = 0;
  let skippedStale = 0;
  for (const product of products) {
    const res = await upsertCanonicalProduct(db, product, nowIso);
    if (res.applied) {
      applied++;
    } else {
      skippedStale++;
    }
  }
  return { applied, skippedStale };
}

export async function softDeleteProduct(
  db: D1Database,
  productId: string,
  deletedAt = new Date().toISOString(),
): Promise<boolean> {
  const existing = await db
    .prepare('SELECT source_updated_at FROM catalog_products WHERE encripta_product_id = ?1')
    .bind(productId)
    .first<{ source_updated_at: string }>();

  if (!existing) return false;
  if (!isPayloadNewerOrEqual(deletedAt, existing.source_updated_at)) {
    return false;
  }

  const res = await db
    .prepare(
      `UPDATE catalog_products
       SET deleted_at = ?2, status = 'archived', source_updated_at = ?2, last_synced_at = ?2
       WHERE encripta_product_id = ?1`,
    )
    .bind(productId, deletedAt)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function softDeleteProductByIdentifier(
  db: D1Database,
  idOrSlug: string,
  deletedAt = new Date().toISOString(),
): Promise<boolean> {
  const existing = await db
    .prepare(
      `SELECT encripta_product_id FROM catalog_products
       WHERE deleted_at IS NULL AND (encripta_product_id = ?1 OR slug = ?1 OR sku = ?1)
       LIMIT 1`,
    )
    .bind(idOrSlug)
    .first<{ encripta_product_id: string }>();

  if (!existing) return false;

  const res = await db
    .prepare(
      `UPDATE catalog_products
       SET deleted_at = ?2,
           status = 'archived',
           source_updated_at = CASE WHEN source_updated_at < ?2 THEN ?2 ELSE source_updated_at END,
           last_synced_at = ?2
       WHERE encripta_product_id = ?1`,
    )
    .bind(existing.encripta_product_id, deletedAt)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function reconcileMissingProducts(
  db: D1Database,
  keepProductIds: Iterable<string>,
  nowIso = new Date().toISOString(),
): Promise<number> {
  const keepSet = new Set(keepProductIds);
  const rowsRes = await db
    .prepare("SELECT encripta_product_id FROM catalog_products WHERE deleted_at IS NULL OR status = 'active'")
    .all<{ encripta_product_id: string }>();

  const toArchive = (rowsRes.results || [])
    .map((r) => r.encripta_product_id)
    .filter((id) => !keepSet.has(id));

  if (toArchive.length === 0) return 0;

  let archived = 0;
  const CHUNK_SIZE = 50;
  for (let i = 0; i < toArchive.length; i += CHUNK_SIZE) {
    const chunk = toArchive.slice(i, i + CHUNK_SIZE);
    const placeholders = chunk.map((_, idx) => `?${idx + 2}`).join(', ');
    const res = await db
      .prepare(
        `UPDATE catalog_products
         SET deleted_at = COALESCE(deleted_at, ?1),
             status = 'archived',
             source_updated_at = CASE WHEN source_updated_at < ?1 THEN ?1 ELSE source_updated_at END,
             last_synced_at = ?1
         WHERE encripta_product_id IN (${placeholders})`,
      )
      .bind(nowIso, ...chunk)
      .run();
    archived += Number(res.meta?.changes ?? 0);
  }

  return archived;
}

export interface CatalogQueryParams {
  page?: number;
  limit?: number;
  category?: string;
  subcategory?: string;
  search?: string;
  featured?: boolean;
  inStock?: boolean;
  updatedSince?: string;
  sort?: CatalogSortOption;
}

export async function queryCatalogProducts(
  db: D1Database,
  params: CatalogQueryParams = {},
): Promise<{
  items: EncriptaCanonicalProduct[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}> {
  const page = Math.max(1, Math.floor(params.page || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(params.limit || 24)));

  const whereClauses: string[] = ['deleted_at IS NULL', "status = 'active'"];
  const bindings: unknown[] = [];

  const bind = (val: unknown): string => {
    bindings.push(val);
    return `?${bindings.length}`;
  };

  if (params.category && params.category !== 'todas') {
    const p1 = bind(params.category);
    const p2 = bind(params.category);
    whereClauses.push(`(category_slug = ${p1} OR category_id = ${p2})`);
  }

  if (params.subcategory && params.subcategory !== 'todas') {
    const p1 = bind(params.subcategory);
    const p2 = bind(params.subcategory);
    whereClauses.push(`(subcategory_slug = ${p1} OR subcategory_id = ${p2})`);
  }

  if (params.featured === true) {
    whereClauses.push('featured = 1');
  }

  if (params.inStock === true) {
    whereClauses.push('in_stock = 1');
  }

  if (params.updatedSince) {
    const p = bind(params.updatedSince);
    whereClauses.push(`source_updated_at >= ${p}`);
  }

  if (params.search && params.search.trim()) {
    const like = `%${params.search.trim().toLowerCase()}%`;
    const b1 = bind(like);
    const b2 = bind(like);
    const b3 = bind(like);
    const b4 = bind(like);
    const b5 = bind(like);
    const b6 = bind(like);
    whereClauses.push(
      `(LOWER(name) LIKE ${b1} OR LOWER(COALESCE(description, '')) LIKE ${b2} OR LOWER(COALESCE(sku, '')) LIKE ${b3} OR LOWER(COALESCE(gtin, '')) LIKE ${b4} OR LOWER(COALESCE(brand, '')) LIKE ${b5} OR LOWER(search_keywords_json) LIKE ${b6})`,
    );
  }

  let orderBy = 'featured DESC, display_order ASC, source_updated_at DESC';
  switch (params.sort) {
    case 'price_asc':
      orderBy = 'price ASC, display_order ASC';
      break;
    case 'price_desc':
      orderBy = 'price DESC, display_order ASC';
      break;
    case 'name':
      orderBy = 'name COLLATE NOCASE ASC';
      break;
    case 'updated_at':
      orderBy = 'source_updated_at DESC';
      break;
    case 'featured':
    default:
      orderBy = 'featured DESC, display_order ASC, source_updated_at DESC';
      break;
  }

  const whereSql = whereClauses.join(' AND ');
  const countRow = await db
    .prepare(`SELECT COUNT(*) AS cnt FROM catalog_products WHERE ${whereSql}`)
    .bind(...bindings)
    .first<{ cnt: number }>();

  const total = Number(countRow?.cnt ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;

  const limitBind = bind(limit);
  const offsetBind = bind(offset);

  const rowsRes = await db
    .prepare(
      `SELECT * FROM catalog_products
       WHERE ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ${limitBind} OFFSET ${offsetBind}`,
    )
    .bind(...bindings)
    .all<CatalogProductRow>();

  return {
    items: (rowsRes.results || []).map(rowToCanonicalProduct),
    total,
    page,
    limit,
    total_pages: totalPages,
  };
}

export async function getCatalogProductByIdOrSlug(
  db: D1Database,
  idOrSlug: string,
): Promise<EncriptaCanonicalProduct | null> {
  const row = await db
    .prepare(
      `SELECT * FROM catalog_products
       WHERE deleted_at IS NULL AND status = 'active'
         AND (encripta_product_id = ?1 OR slug = ?1 OR sku = ?1)
       LIMIT 1`,
    )
    .bind(idOrSlug)
    .first<CatalogProductRow>();

  return row ? rowToCanonicalProduct(row) : null;
}

export async function upsertCategories(
  db: D1Database,
  categories: EncriptaCategoryItem[],
  nowIso = new Date().toISOString(),
): Promise<string[]> {
  interface FlatCategoryEntry {
    cat: EncriptaCategoryItem;
    hidden: boolean;
  }

  const flatten = (
    list: EncriptaCategoryItem[],
    parentId: string | null = null,
    parentHidden = false,
  ): FlatCategoryEntry[] => {
    const out: FlatCategoryEntry[] = [];
    for (const c of list) {
      const hidden = parentHidden || isCategoryHiddenOrDeleted(c);
      out.push({ cat: { ...c, parent_id: c.parent_id ?? parentId }, hidden });
      if (Array.isArray(c.subcategories) && c.subcategories.length > 0) {
        out.push(...flatten(c.subcategories, c.id, hidden));
      }
    }
    return out;
  };

  const flat = flatten(categories);
  const activeIds: string[] = [];

  for (const { cat, hidden } of flat) {
    if (!cat.id || !cat.slug) continue;
    const isActive = hidden ? 0 : 1;
    const deletedAt = hidden ? cat.deleted_at || nowIso : null;

    await db
      .prepare(
        `INSERT INTO catalog_categories (encripta_category_id, parent_id, name, slug, product_count, image_url, description, is_active, deleted_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
         ON CONFLICT(encripta_category_id) DO UPDATE SET
           parent_id = excluded.parent_id,
           name = excluded.name,
           slug = excluded.slug,
           product_count = excluded.product_count,
           image_url = COALESCE(excluded.image_url, catalog_categories.image_url),
           description = COALESCE(excluded.description, catalog_categories.description),
           is_active = excluded.is_active,
           deleted_at = excluded.deleted_at,
           updated_at = excluded.updated_at`,
      )
      .bind(
        cat.id,
        cat.parent_id ?? null,
        cat.name,
        cat.slug,
        Number(cat.product_count ?? 0),
        cat.image_url ?? null,
        cat.description ?? null,
        isActive,
        deletedAt,
        cat.updated_at || nowIso,
      )
      .run();

    if (!hidden) {
      activeIds.push(cat.id);
    }
  }

  return activeIds;
}

export async function softDeleteCategory(
  db: D1Database,
  target: { id?: string; slug?: string },
  deletedAt = new Date().toISOString(),
): Promise<number> {
  const matchedIds = new Set<string>();
  if (target.id) {
    const byId = await db
      .prepare('SELECT encripta_category_id FROM catalog_categories WHERE encripta_category_id = ?1')
      .bind(target.id)
      .all<{ encripta_category_id: string }>();
    for (const r of byId.results || []) matchedIds.add(r.encripta_category_id);
  }
  if (target.slug) {
    const bySlug = await db
      .prepare('SELECT encripta_category_id FROM catalog_categories WHERE slug = ?1')
      .bind(target.slug)
      .all<{ encripta_category_id: string }>();
    for (const r of bySlug.results || []) matchedIds.add(r.encripta_category_id);
  }

  if (matchedIds.size === 0) return 0;

  let affected = 0;
  for (const catId of matchedIds) {
    const res = await db
      .prepare(
        `UPDATE catalog_categories
         SET is_active = 0, deleted_at = ?2, updated_at = ?2
         WHERE encripta_category_id = ?1 OR parent_id = ?1`,
      )
      .bind(catId, deletedAt)
      .run();
    affected += Number(res.meta?.changes ?? 0);
  }
  return affected;
}

export async function reconcileMissingCategories(
  db: D1Database,
  keepCategoryIds: Iterable<string>,
  nowIso = new Date().toISOString(),
): Promise<number> {
  const keepSet = new Set(keepCategoryIds);
  const rowsRes = await db
    .prepare('SELECT encripta_category_id FROM catalog_categories WHERE deleted_at IS NULL OR is_active = 1')
    .all<{ encripta_category_id: string }>();

  const toDeactivate = (rowsRes.results || [])
    .map((r) => r.encripta_category_id)
    .filter((id) => !keepSet.has(id));

  if (toDeactivate.length === 0) return 0;

  let deactivated = 0;
  const CHUNK_SIZE = 50;
  for (let i = 0; i < toDeactivate.length; i += CHUNK_SIZE) {
    const chunk = toDeactivate.slice(i, i + CHUNK_SIZE);
    const placeholders = chunk.map((_, idx) => `?${idx + 2}`).join(', ');
    const res = await db
      .prepare(
        `UPDATE catalog_categories
         SET is_active = 0,
             deleted_at = COALESCE(deleted_at, ?1),
             updated_at = ?1
         WHERE encripta_category_id IN (${placeholders})`,
      )
      .bind(nowIso, ...chunk)
      .run();
    deactivated += Number(res.meta?.changes ?? 0);
  }

  return deactivated;
}

export function extractFirstProductImage(mediaJson: string | null, variantsJson: string | null): string | null {
  const media = safeJsonParse<EncriptaProductMedia>(mediaJson, DEFAULT_MEDIA);
  if (media.cover_url?.trim()) return media.cover_url.trim();

  if (Array.isArray(media.images) && media.images.length > 0) {
    const sorted = [...media.images].sort((a, b) => {
      if (a.is_cover && !b.is_cover) return -1;
      if (!a.is_cover && b.is_cover) return 1;
      return (a.order ?? 0) - (b.order ?? 0);
    });
    const firstImg = sorted.find((img) => img.url?.trim());
    if (firstImg?.url?.trim()) return firstImg.url.trim();
  }

  const variants = safeJsonParse<EncriptaProductVariant[]>(variantsJson, []);
  if (Array.isArray(variants) && variants.length > 0) {
    const activeDefault = variants.find((v) => v.is_default && v.image_url?.trim());
    if (activeDefault?.image_url?.trim()) return activeDefault.image_url.trim();
    const anyVariant = variants.find((v) => v.image_url?.trim());
    if (anyVariant?.image_url?.trim()) return anyVariant.image_url.trim();
  }

  return null;
}

export async function listCategories(db: D1Database): Promise<EncriptaCategoryItem[]> {
  const res = await db
    .prepare(
      `SELECT encripta_category_id, parent_id, name, slug, product_count, image_url, description, is_active, deleted_at, updated_at
       FROM catalog_categories
       WHERE deleted_at IS NULL AND is_active = 1
       ORDER BY name COLLATE NOCASE ASC`,
    )
    .all<CatalogCategoryRow>();

  const rows = res.results || [];

  // Contagem estrita e capa representativa a partir apenas de produtos ativos no D1
  const prodRes = await db
    .prepare(
      `SELECT encripta_product_id, category_id, subcategory_id, media_json, variants_json
       FROM catalog_products
       WHERE deleted_at IS NULL AND status = 'active'
       ORDER BY featured DESC, display_order ASC, source_updated_at DESC`,
    )
    .all<{
      encripta_product_id: string;
      category_id: string | null;
      subcategory_id: string | null;
      media_json: string;
      variants_json: string;
    }>();

  const productIdsByCatId = new Map<string, Set<string>>();
  const derivedImageByCatId = new Map<string, string>();

  const addProductToCat = (catId: string, prodId: string, imgUrl: string | null) => {
    let set = productIdsByCatId.get(catId);
    if (!set) {
      set = new Set<string>();
      productIdsByCatId.set(catId, set);
    }
    set.add(prodId);
    if (imgUrl && !derivedImageByCatId.has(catId)) {
      derivedImageByCatId.set(catId, imgUrl);
    }
  };

  for (const p of prodRes.results || []) {
    const imgUrl = extractFirstProductImage(p.media_json, p.variants_json);
    if (p.category_id) {
      addProductToCat(p.category_id, p.encripta_product_id, imgUrl);
    }
    if (p.subcategory_id && p.subcategory_id !== p.category_id) {
      addProductToCat(p.subcategory_id, p.encripta_product_id, imgUrl);
    }
  }

  const byId = new Map<string, EncriptaCategoryItem>();
  for (const r of rows) {
    byId.set(r.encripta_category_id, {
      id: r.encripta_category_id,
      parent_id: r.parent_id,
      name: r.name,
      slug: r.slug,
      image_url: r.image_url || derivedImageByCatId.get(r.encripta_category_id) || null,
      description: r.description ?? null,
      product_count: productIdsByCatId.get(r.encripta_category_id)?.size ?? 0,
      is_active: true,
      deleted_at: null,
      updated_at: r.updated_at,
      subcategories: [],
    });
  }

  const roots: EncriptaCategoryItem[] = [];
  for (const item of byId.values()) {
    if (item.parent_id) {
      // Se a categoria pai não estiver ativa/visível em byId, não promove subcategoria órfã para raiz
      const parent = byId.get(item.parent_id);
      if (parent) {
        parent.subcategories!.push(item);
      }
    } else {
      roots.push(item);
    }
  }

  const visibleRoots: EncriptaCategoryItem[] = [];
  for (const root of roots) {
    const activeSubs = (root.subcategories || []).filter((sub) => (sub.product_count ?? 0) > 0);
    root.subcategories = activeSubs;

    const unionIds = new Set<string>(productIdsByCatId.get(root.id) || []);
    for (const sub of activeSubs) {
      const subSet = productIdsByCatId.get(sub.id);
      if (subSet) {
        for (const pid of subSet) unionIds.add(pid);
      }
    }
    root.product_count = unionIds.size;

    // Fallback: se categoria pai não tiver capa própria mas alguma subcategoria ativa tiver foto real, herdar
    if (!root.image_url && activeSubs.length > 0) {
      const subWithImage = activeSubs.find((s) => Boolean(s.image_url));
      if (subWithImage?.image_url) {
        root.image_url = subWithImage.image_url;
      }
    }

    // Oculta automaticamente categorias órfãs sem nenhum produto ativo
    if (root.product_count > 0) {
      visibleRoots.push(root);
    }
  }

  return visibleRoots;
}

export async function getCacheMeta(db: D1Database, id = 'catalog'): Promise<CatalogCacheMeta | null> {
  const row = await db
    .prepare('SELECT id, catalog_version, etag, last_pulled_at, manifest_json FROM catalog_cache_meta WHERE id = ?1')
    .bind(id)
    .first<CatalogCacheMeta>();
  return row || null;
}

export async function setCacheMeta(
  db: D1Database,
  meta: { id?: string; catalog_version?: string | null; etag?: string | null; last_pulled_at?: string | null; manifest_json?: string | null },
): Promise<void> {
  const id = meta.id || 'catalog';
  await db
    .prepare(
      `INSERT INTO catalog_cache_meta (id, catalog_version, etag, last_pulled_at, manifest_json)
       VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(id) DO UPDATE SET
         catalog_version = COALESCE(excluded.catalog_version, catalog_cache_meta.catalog_version),
         etag = CASE WHEN excluded.etag IS NOT NULL THEN excluded.etag ELSE catalog_cache_meta.etag END,
         last_pulled_at = COALESCE(excluded.last_pulled_at, catalog_cache_meta.last_pulled_at),
         manifest_json = COALESCE(excluded.manifest_json, catalog_cache_meta.manifest_json)`,
    )
    .bind(
      id,
      meta.catalog_version ?? null,
      meta.etag ?? null,
      meta.last_pulled_at ?? new Date().toISOString(),
      meta.manifest_json ?? null,
    )
    .run();
}

export async function clearCacheMeta(db: D1Database): Promise<void> {
  await db.prepare('DELETE FROM catalog_cache_meta').run();
}

export async function purgeLocalCatalogCache(db: D1Database): Promise<void> {
  await db.prepare('DELETE FROM catalog_products').run();
  await db.prepare('DELETE FROM catalog_categories').run();
  await db.prepare('DELETE FROM catalog_cache_meta').run();
}

export async function getWebhookDelivery(
  db: D1Database,
  deliveryId: string,
): Promise<WebhookInboxLogEntry | null> {
  const row = await db
    .prepare(
      `SELECT delivery_id, event, site_id, http_status_returned, processed_at, error_message
       FROM webhook_inbox_log WHERE delivery_id = ?1`,
    )
    .bind(deliveryId)
    .first<WebhookInboxLogEntry>();
  return row || null;
}

export async function recordWebhookDelivery(
  db: D1Database,
  entry: WebhookInboxLogEntry,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO webhook_inbox_log (delivery_id, event, site_id, http_status_returned, processed_at, error_message)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(delivery_id) DO UPDATE SET
         event = excluded.event,
         site_id = excluded.site_id,
         http_status_returned = excluded.http_status_returned,
         processed_at = excluded.processed_at,
         error_message = excluded.error_message`,
    )
    .bind(
      entry.delivery_id,
      entry.event,
      entry.site_id ?? null,
      entry.http_status_returned,
      entry.processed_at,
      entry.error_message ?? null,
    )
    .run();
}

export async function listRecentWebhooks(db: D1Database, limit = 50): Promise<WebhookInboxLogEntry[]> {
  const res = await db
    .prepare(
      `SELECT delivery_id, event, site_id, http_status_returned, processed_at, error_message
       FROM webhook_inbox_log
       ORDER BY processed_at DESC
       LIMIT ?1`,
    )
    .bind(Math.min(200, Math.max(1, limit)))
    .all<WebhookInboxLogEntry>();
  return res.results || [];
}

export async function getCatalogStats(db: D1Database): Promise<{
  activeProducts: number;
  archivedProducts: number;
  categoriesCount: number;
  hiddenCategoriesCount: number;
  cacheMeta: CatalogCacheMeta | null;
  recentWebhooks: WebhookInboxLogEntry[];
}> {
  const prodCountRow = await db
    .prepare("SELECT COUNT(*) AS cnt FROM catalog_products WHERE deleted_at IS NULL AND status = 'active'")
    .first<{ cnt: number }>();
  const archivedCountRow = await db
    .prepare("SELECT COUNT(*) AS cnt FROM catalog_products WHERE deleted_at IS NOT NULL OR status != 'active'")
    .first<{ cnt: number }>();
  const totalCatCountRow = await db
    .prepare('SELECT COUNT(*) AS cnt FROM catalog_categories')
    .first<{ cnt: number }>();

  const visibleCats = await listCategories(db);
  const countNested = (items: EncriptaCategoryItem[]): number =>
    items.reduce((acc, item) => acc + 1 + countNested(item.subcategories || []), 0);
  const visibleCategoriesCount = countNested(visibleCats);
  const totalDbCategories = Number(totalCatCountRow?.cnt ?? 0);

  const cacheMeta = await getCacheMeta(db, 'catalog');
  const recentWebhooks = await listRecentWebhooks(db, 50);

  return {
    activeProducts: Number(prodCountRow?.cnt ?? 0),
    archivedProducts: Number(archivedCountRow?.cnt ?? 0),
    categoriesCount: visibleCategoriesCount,
    hiddenCategoriesCount: Math.max(0, totalDbCategories - visibleCategoriesCount),
    cacheMeta,
    recentWebhooks,
  };
}

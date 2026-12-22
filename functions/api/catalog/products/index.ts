import { CatalogProductsResponse, CatalogSortOption } from '../../../../src/types/encripta';
import { getCatalogStats, queryCatalogProducts } from '../../../_lib/catalogStore';
import { isPullConfigured, syncCatalogFromEncripta } from '../../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../../_lib/env';
import { getAllSettings } from '../../../_lib/settings';

const ALLOWED_SORTS: CatalogSortOption[] = ['featured', 'price_asc', 'price_desc', 'name', 'updated_at'];

export async function handleGetProducts(request: Request, env: PagesEnv): Promise<Response> {
  const settings = await getAllSettings(env.DB, env);
  const url = new URL(request.url);
  const sp = url.searchParams;

  const pullReady = isPullConfigured(settings);
  let notModified = false;

  if (pullReady && settings.ENCRIPTA_SYNC_MODE !== 'push') {
    const forceFull = sp.get('refresh') === 'true';
    const bypassTtl = forceFull || settings.ENCRIPTA_SYNC_MODE === 'pull';
    const syncRes = await syncCatalogFromEncripta(env.DB, settings, {
      force: forceFull,
      bypassTtl,
    });
    notModified = syncRes.notModified;
  }

  const page = Math.max(1, Number(sp.get('page')) || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get('limit')) || 24));
  const category = sp.get('category') || undefined;
  const subcategory = sp.get('subcategory') || undefined;
  const search = sp.get('search') || undefined;
  const featured = sp.get('featured') === 'true' ? true : undefined;
  const inStock = sp.get('in_stock') === 'true' ? true : undefined;
  const updatedSince = sp.get('updated_since') || undefined;
  const rawSort = (sp.get('sort') || 'featured') as CatalogSortOption;
  const sort: CatalogSortOption = ALLOWED_SORTS.includes(rawSort) ? rawSort : 'featured';

  const result = await queryCatalogProducts(env.DB, {
    page,
    limit,
    category,
    subcategory,
    search,
    featured,
    inStock,
    updatedSince,
    sort,
  });

  const stats = await getCatalogStats(env.DB);
  const isEncriptaSource =
    stats.activeProducts > 0 ||
    pullReady ||
    Boolean(settings.ENCRIPTA_SITE_ID) ||
    Boolean(settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET);

  const responseBody: CatalogProductsResponse = {
    source: isEncriptaSource ? 'encripta' : 'local',
    not_modified: notModified,
    items: result.items,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      total_pages: result.total_pages,
    },
  };

  return jsonResponse(responseBody, 200);
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleGetProducts(request, env);
};

import { requireAdminSession } from '../../../_lib/adminAuth';
import { clearCacheMeta, getCatalogStats, purgeLocalCatalogCache } from '../../../_lib/catalogStore';
import {
  isPullConfigured,
  syncCatalogFromEncripta,
  syncCategoriesFromEncripta,
  syncManifestFromEncripta,
} from '../../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../../_lib/env';
import { getAllSettings } from '../../../_lib/settings';

interface AdminResyncBody {
  purge_before_sync?: boolean;
  purge_only?: boolean;
}

export async function handleAdminResync(request: Request, env: PagesEnv): Promise<Response> {
  const authError = await requireAdminSession(request, env);
  if (authError) return authError;

  let body: AdminResyncBody = {};
  try {
    const raw = await request.text();
    if (raw.trim()) {
      body = JSON.parse(raw) as AdminResyncBody;
    }
  } catch {
    body = {};
  }

  if (body.purge_only === true) {
    await purgeLocalCatalogCache(env.DB);
    const stats = await getCatalogStats(env.DB);
    return jsonResponse(
      {
        ok: true,
        purged: true,
        applied_products: 0,
        skipped_stale_products: 0,
        pruned_products: 0,
        pruned_categories: 0,
        active_products_total: stats.activeProducts,
        archived_products_total: stats.archivedProducts,
        categories_total: stats.categoriesCount,
      },
      200,
    );
  }

  const settings = await getAllSettings(env.DB, env);
  if (!isPullConfigured(settings)) {
    return jsonResponse(
      {
        ok: false,
        error: 'Configure ENCRIPTA_API_BASE_URL e ENCRIPTA_CATALOG_API_KEY antes de ressincronizar via Pull API.',
      },
      400,
    );
  }

  if (body.purge_before_sync === true) {
    await purgeLocalCatalogCache(env.DB);
  } else {
    await clearCacheMeta(env.DB);
  }

  const manifestRes = await syncManifestFromEncripta(env.DB, settings, true);
  const categoriesRes = await syncCategoriesFromEncripta(env.DB, settings, true);
  const catalogRes = await syncCatalogFromEncripta(env.DB, settings, true);
  const stats = await getCatalogStats(env.DB);

  const hasError = manifestRes.error || categoriesRes.error || catalogRes.error;

  return jsonResponse(
    {
      ok: !hasError,
      purged: body.purge_before_sync === true,
      manifest_error: manifestRes.error || null,
      categories_error: categoriesRes.error || null,
      catalog_error: catalogRes.error || null,
      applied_products: catalogRes.appliedCount,
      skipped_stale_products: catalogRes.skippedStaleCount,
      pruned_products: catalogRes.prunedCount,
      pruned_categories: categoriesRes.prunedCount,
      active_products_total: stats.activeProducts,
      archived_products_total: stats.archivedProducts,
      categories_total: stats.categoriesCount,
    },
    hasError ? 502 : 200,
  );
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleAdminResync(request, env);
};

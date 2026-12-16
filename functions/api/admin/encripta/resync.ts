import { requireAdminSession } from '../../../_lib/adminAuth';
import { clearCacheMeta, getCatalogStats } from '../../../_lib/catalogStore';
import {
  isPullConfigured,
  syncCatalogFromEncripta,
  syncCategoriesFromEncripta,
  syncManifestFromEncripta,
} from '../../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../../_lib/env';
import { getAllSettings } from '../../../_lib/settings';

export async function handleAdminResync(request: Request, env: PagesEnv): Promise<Response> {
  const authError = await requireAdminSession(request, env);
  if (authError) return authError;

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

  await clearCacheMeta(env.DB);
  const manifestRes = await syncManifestFromEncripta(env.DB, settings, true);
  const categoriesRes = await syncCategoriesFromEncripta(env.DB, settings, true);
  const catalogRes = await syncCatalogFromEncripta(env.DB, settings, true);
  const stats = await getCatalogStats(env.DB);

  const hasError = manifestRes.error || categoriesRes.error || catalogRes.error;

  return jsonResponse(
    {
      ok: !hasError,
      manifest_error: manifestRes.error || null,
      categories_error: categoriesRes.error || null,
      catalog_error: catalogRes.error || null,
      applied_products: catalogRes.appliedCount,
      skipped_stale_products: catalogRes.skippedStaleCount,
      active_products_total: stats.activeProducts,
      categories_total: stats.categoriesCount,
    },
    hasError ? 502 : 200,
  );
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleAdminResync(request, env);
};

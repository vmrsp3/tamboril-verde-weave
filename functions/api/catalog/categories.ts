import { getCatalogStats, listCategories } from '../../_lib/catalogStore';
import { isPullConfigured, syncCategoriesFromEncripta } from '../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';

export async function handleGetCategories(request: Request, env: PagesEnv): Promise<Response> {
  const settings = await getAllSettings(env.DB, env);
  const url = new URL(request.url);
  const force = url.searchParams.get('refresh') === 'true';
  const pullReady = isPullConfigured(settings);

  if (settings.ENCRIPTA_SYNC_MODE !== 'push' && pullReady) {
    await syncCategoriesFromEncripta(env.DB, settings, force);
  }

  const categories = await listCategories(env.DB);
  const stats = await getCatalogStats(env.DB);
  const useEncriptaSource =
    categories.length > 0 ||
    stats.activeProducts > 0 ||
    pullReady ||
    Boolean(settings.ENCRIPTA_SITE_ID) ||
    Boolean(settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET);

  return jsonResponse(
    {
      source: useEncriptaSource ? 'encripta' : 'local',
      categories,
    },
    200,
  );
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleGetCategories(request, env);
};

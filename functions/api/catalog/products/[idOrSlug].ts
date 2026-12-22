import { getCatalogProductByIdOrSlug, getCatalogStats } from '../../../_lib/catalogStore';
import { isPullConfigured, pullSingleProductFromEncripta } from '../../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../../_lib/env';
import { getAllSettings } from '../../../_lib/settings';

export async function handleGetProductByIdOrSlug(
  _request: Request,
  env: PagesEnv,
  idOrSlug: string,
): Promise<Response> {
  const settings = await getAllSettings(env.DB, env);
  const pullReady = isPullConfigured(settings);

  let product = null;
  if (settings.ENCRIPTA_SYNC_MODE === 'pull' && pullReady) {
    product = await pullSingleProductFromEncripta(env.DB, settings, idOrSlug);
  }

  if (!product) {
    product = await getCatalogProductByIdOrSlug(env.DB, idOrSlug);
  }

  if (!product && settings.ENCRIPTA_SYNC_MODE !== 'push' && pullReady) {
    product = await pullSingleProductFromEncripta(env.DB, settings, idOrSlug);
  }

  const stats = await getCatalogStats(env.DB);
  const source: 'encripta' | 'local' =
    stats.activeProducts > 0 ||
    pullReady ||
    Boolean(settings.ENCRIPTA_SITE_ID) ||
    Boolean(settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET)
      ? 'encripta'
      : 'local';

  if (!product) {
    return jsonResponse({ source, product: null, error: 'Produto não encontrado.' }, 404);
  }

  return jsonResponse({ source, product }, 200);
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env, params }) => {
  const raw = params.idOrSlug;
  const idOrSlug = Array.isArray(raw) ? raw[0] : raw || '';
  if (!idOrSlug) {
    return jsonResponse({ error: 'Identificador de produto ausente.' }, 400);
  }
  return handleGetProductByIdOrSlug(request, env, decodeURIComponent(idOrSlug));
};

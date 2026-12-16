import { EncriptaCheckoutMode, EncriptaSyncMode, StoreManifestResponse } from '../../../src/types/encripta';
import { getCacheMeta, getCatalogStats } from '../../_lib/catalogStore';
import { isPullConfigured, syncManifestFromEncripta } from '../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';

export async function handleGetManifest(_request: Request, env: PagesEnv): Promise<Response> {
  const settings = await getAllSettings(env.DB, env);
  const syncMode = (settings.ENCRIPTA_SYNC_MODE || 'hybrid') as EncriptaSyncMode;
  const checkoutMode = (settings.ENCRIPTA_CHECKOUT_MODE || 'native_checkout') as EncriptaCheckoutMode;
  const pullReady = isPullConfigured(settings);

  let rawManifest: Record<string, unknown> | null = null;
  if (syncMode !== 'push' && pullReady) {
    const syncRes = await syncManifestFromEncripta(env.DB, settings, false);
    rawManifest = syncRes.manifest;
  } else {
    const cached = await getCacheMeta(env.DB, 'manifest');
    if (cached?.manifest_json) {
      try {
        rawManifest = JSON.parse(cached.manifest_json);
      } catch {
        rawManifest = null;
      }
    }
  }

  const stats = await getCatalogStats(env.DB);
  const connected = Boolean(pullReady || settings.ENCRIPTA_SITE_ID || stats.activeProducts > 0);
  const source: 'encripta' | 'local' = connected ? 'encripta' : 'local';

  const body: StoreManifestResponse = {
    connected,
    source,
    currency: settings.ENCRIPTA_STORE_CURRENCY || 'BRL',
    locale: settings.ENCRIPTA_STORE_LOCALE || 'pt-BR',
    sync_mode: syncMode,
    checkout_mode: checkoutMode,
    shipping_origin_zip: settings.ENCRIPTA_SHIPPING_ORIGIN_ZIP || '76200000',
    cache_ttl_seconds: Number(settings.ENCRIPTA_CACHE_TTL_SECONDS) || 120,
    catalog_version: stats.cacheMeta?.catalog_version ?? null,
    last_pulled_at: stats.cacheMeta?.last_pulled_at ?? null,
    site: settings.ENCRIPTA_SITE_ID ? { id: settings.ENCRIPTA_SITE_ID } : undefined,
    raw_manifest: rawManifest,
  };

  return jsonResponse(body, 200);
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleGetManifest(request, env);
};

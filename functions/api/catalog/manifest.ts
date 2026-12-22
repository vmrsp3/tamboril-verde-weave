import { EncriptaCheckoutMode, EncriptaSyncMode, StoreManifestResponse } from '../../../src/types/encripta';
import { getCatalogStats } from '../../_lib/catalogStore';
import { isPullConfigured, syncManifestFromEncripta } from '../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';

export async function handleGetManifest(_request: Request, env: PagesEnv): Promise<Response> {
  const settings = await getAllSettings(env.DB, env);
  const syncMode = (settings.ENCRIPTA_SYNC_MODE || 'hybrid') as EncriptaSyncMode;
  const checkoutMode = (settings.ENCRIPTA_CHECKOUT_MODE || 'native_checkout') as EncriptaCheckoutMode;
  const pullReady = isPullConfigured(settings);

  if (syncMode !== 'push' && pullReady) {
    await syncManifestFromEncripta(env.DB, settings, false);
  }

  const stats = await getCatalogStats(env.DB);
  const connected = Boolean(
    pullReady ||
      settings.ENCRIPTA_SITE_ID ||
      settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET ||
      stats.activeProducts > 0,
  );
  const source: 'encripta' | 'local' = connected ? 'encripta' : 'local';

  // Minimização de dados públicos: não expõe site_id, raw_manifest, sync_mode, TTL ou versão interna no F12.
  const body: StoreManifestResponse = {
    connected,
    source,
    currency: settings.ENCRIPTA_STORE_CURRENCY || 'BRL',
    locale: settings.ENCRIPTA_STORE_LOCALE || 'pt-BR',
    checkout_mode: checkoutMode,
    shipping_origin_zip: settings.ENCRIPTA_SHIPPING_ORIGIN_ZIP || '76200000',
  };

  return jsonResponse(body, 200);
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleGetManifest(request, env);
};

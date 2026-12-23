import {
  EncriptaCheckoutMode,
  EncriptaRemoteManifest,
  EncriptaSyncMode,
  StoreManifestResponse,
} from '../../../src/types/encripta';
import { getCatalogStats } from '../../_lib/catalogStore';
import { isPullConfigured, syncManifestFromEncripta } from '../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';
import { readCachedRemoteManifest, resolveEffectiveOriginZip } from '../shipping/quote';

export async function handleGetManifest(_request: Request, env: PagesEnv): Promise<Response> {
  const settings = await getAllSettings(env.DB, env);
  const syncMode = (settings.ENCRIPTA_SYNC_MODE || 'hybrid') as EncriptaSyncMode;
  const checkoutMode = (settings.ENCRIPTA_CHECKOUT_MODE || 'native_checkout') as EncriptaCheckoutMode;
  const pullReady = isPullConfigured(settings);

  let remoteManifest: EncriptaRemoteManifest | null = null;
  if (syncMode !== 'push' && pullReady) {
    const syncRes = await syncManifestFromEncripta(env.DB, settings, false);
    remoteManifest = (syncRes.manifest as EncriptaRemoteManifest | null) ?? null;
  }
  if (!remoteManifest) {
    remoteManifest = await readCachedRemoteManifest(env.DB);
  }

  const stats = await getCatalogStats(env.DB);
  const connected = Boolean(
    pullReady ||
      settings.ENCRIPTA_SITE_ID ||
      settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET ||
      stats.activeProducts > 0,
  );
  const source: 'encripta' | 'local' = connected ? 'encripta' : 'local';
  const shippingOriginZip = await resolveEffectiveOriginZip(env.DB, settings, remoteManifest);

  // Minimização de dados públicos: não expõe site_id, raw_manifest, sync_mode, TTL ou versão interna no F12.
  const body: StoreManifestResponse = {
    connected,
    source,
    currency: settings.ENCRIPTA_STORE_CURRENCY || 'BRL',
    locale: settings.ENCRIPTA_STORE_LOCALE || 'pt-BR',
    checkout_mode: checkoutMode,
    shipping_origin_zip: shippingOriginZip,
  };

  return jsonResponse(body, 200);
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleGetManifest(request, env);
};

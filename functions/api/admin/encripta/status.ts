import { requireAdminSession } from '../../../_lib/adminAuth';
import { getCatalogStats } from '../../../_lib/catalogStore';
import { isPullConfigured } from '../../../_lib/encriptaPull';
import { jsonResponse, PagesEnv } from '../../../_lib/env';
import { getAllSettings } from '../../../_lib/settings';
import { readCachedRemoteManifest, resolveShippingProviderUrl } from '../../shipping/quote';

export async function handleAdminStatus(request: Request, env: PagesEnv): Promise<Response> {
  const authError = await requireAdminSession(request, env);
  if (authError) return authError;

  const settings = await getAllSettings(env.DB, env);
  const stats = await getCatalogStats(env.DB);
  const remoteManifest = await readCachedRemoteManifest(env.DB);
  const shippingProviderUrl = resolveShippingProviderUrl(settings, remoteManifest);
  const origin = new URL(request.url).origin;

  let pendingOpRetries = 0;
  try {
    const retryRow = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM store_orders WHERE encripta_op_sync_status = 'retry_pending'",
    ).first<{ cnt: number }>();
    pendingOpRetries = Number(retryRow?.cnt ?? 0);
  } catch {
    pendingOpRetries = 0;
  }

  return jsonResponse(
    {
      ok: true,
      webhook_endpoint_url: `${origin}/api/webhooks/encripta/catalog`,
      payment_webhook_endpoint_url: `${origin}/api/webhooks/payments`,
      pull_configured: isPullConfigured(settings),
      push_configured: Boolean(settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET),
      orders_configured: Boolean(settings.ENCRIPTA_ORDERS_WEBHOOK_URL),
      payments_configured: Boolean(settings.PAYMENT_PROVIDER_API_URL),
      shipping_provider_configured: Boolean(shippingProviderUrl),
      pending_op_retries: pendingOpRetries,
      sync_mode: settings.ENCRIPTA_SYNC_MODE,
      checkout_mode: settings.ENCRIPTA_CHECKOUT_MODE,
      active_products: stats.activeProducts,
      archived_products: stats.archivedProducts,
      categories_count: stats.categoriesCount,
      hidden_categories_count: stats.hiddenCategoriesCount,
      cache_meta: stats.cacheMeta,
      recent_webhooks: stats.recentWebhooks,
    },
    200,
  );
}

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleAdminStatus(request, env);
};

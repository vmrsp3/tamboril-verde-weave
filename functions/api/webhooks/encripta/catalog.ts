import {
  EncriptaWebhookDeletedData,
  EncriptaWebhookEnvelope,
  EncriptaWebhookEvent,
  EncriptaWebhookFullSyncData,
  EncriptaWebhookProductData,
  EncriptaWebhookResponse,
} from '../../../../src/types/encripta';
import {
  getWebhookDelivery,
  recordWebhookDelivery,
  softDeleteProduct,
  upsertCanonicalProduct,
  upsertCanonicalProductsBatch,
} from '../../../_lib/catalogStore';
import { timingSafeEqualStr, verifyEncriptaSignature } from '../../../_lib/crypto';
import { jsonResponse, PagesEnv } from '../../../_lib/env';
import { getAllSettings } from '../../../_lib/settings';

export async function handleCatalogWebhook(request: Request, env: PagesEnv): Promise<Response> {
  const nowIso = new Date().toISOString();
  const headerEvent = request.headers.get('X-Encripta-Event')?.trim() || '';
  const headerDeliveryId = request.headers.get('X-Encripta-Delivery-Id')?.trim() || '';
  const headerSiteId = request.headers.get('X-Encripta-Site-Id')?.trim() || '';

  const logAndReply = async (
    payload: EncriptaWebhookResponse,
    status: number,
    deliveryId = headerDeliveryId || `err_${Date.now()}`,
    event = headerEvent || 'unknown',
    siteId: string | null = headerSiteId || null,
    errorMessage: string | null = null,
  ): Promise<Response> => {
    try {
      if (deliveryId) {
        await recordWebhookDelivery(env.DB, {
          delivery_id: deliveryId,
          event,
          site_id: siteId,
          http_status_returned: status,
          processed_at: nowIso,
          error_message: errorMessage,
        });
      }
    } catch (logErr) {
      console.error('[Webhook] Falha ao gravar webhook_inbox_log:', logErr);
    }
    return jsonResponse(payload, status);
  };

  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({ ok: false, delivery_id: headerDeliveryId, error: 'Falha ao ler corpo da requisição.' }, 400);
  }

  const settings = await getAllSettings(env.DB, env);

  // 1. Autenticação opcional adicional (Bearer ou header customizado)
  if (settings.ENCRIPTA_WEBHOOK_AUTH_TOKEN) {
    const expectedToken = settings.ENCRIPTA_WEBHOOK_AUTH_TOKEN;
    const customHeader = settings.ENCRIPTA_WEBHOOK_CUSTOM_HEADER_NAME.trim();
    let tokenMatched = false;

    if (customHeader) {
      const provided = request.headers.get(customHeader) || '';
      tokenMatched = timingSafeEqualStr(provided, expectedToken);
    } else {
      const authHeader = request.headers.get('Authorization') || '';
      tokenMatched = timingSafeEqualStr(authHeader, `Bearer ${expectedToken}`);
    }

    if (!tokenMatched) {
      return jsonResponse(
        { ok: false, delivery_id: headerDeliveryId, error: 'Token adicional de webhook inválido ou ausente.' },
        401,
      );
    }
  }

  // 2. Validação de X-Encripta-Site-Id quando configurado
  if (settings.ENCRIPTA_SITE_ID) {
    if (!headerSiteId || headerSiteId.toLowerCase() !== settings.ENCRIPTA_SITE_ID.toLowerCase()) {
      return jsonResponse(
        { ok: false, delivery_id: headerDeliveryId, error: 'X-Encripta-Site-Id não corresponde à conexão configurada.' },
        403,
      );
    }
  }

  // 3. Verificação obrigatória de assinatura HMAC-SHA256 + anti-replay (<= 300s) sobre rawBody
  if (!settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET) {
    return jsonResponse(
      { ok: false, delivery_id: headerDeliveryId, error: 'ENCRIPTA_WEBHOOK_SIGNING_SECRET não configurado no site.' },
      503,
    );
  }

  const sigCheck = await verifyEncriptaSignature({
    secret: settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET,
    timestampHeader: request.headers.get('X-Encripta-Timestamp'),
    rawBody,
    signatureHeader: request.headers.get('X-Encripta-Signature'),
  });

  if (!sigCheck.ok) {
    return jsonResponse(
      {
        ok: false,
        delivery_id: headerDeliveryId,
        error: `Falha na validação HMAC/anti-replay (${sigCheck.reason}).`,
      },
      401,
    );
  }

  // 4. Parse seguro do envelope JSON após assinatura autenticada
  let envelope: EncriptaWebhookEnvelope;
  try {
    envelope = JSON.parse(rawBody) as EncriptaWebhookEnvelope;
  } catch {
    return logAndReply(
      { ok: false, delivery_id: headerDeliveryId, error: 'JSON inválido no corpo do webhook.' },
      400,
      headerDeliveryId || `invalid_json_${Date.now()}`,
      headerEvent || 'invalid_json',
      headerSiteId || null,
      'JSON inválido',
    );
  }

  const deliveryId = headerDeliveryId || envelope.delivery_id?.trim() || '';
  const event = (headerEvent || envelope.event) as EncriptaWebhookEvent;
  const envelopeSiteId = envelope.site_id?.trim() || headerSiteId || null;

  if (!deliveryId || !event) {
    return jsonResponse(
      { ok: false, delivery_id: deliveryId, error: 'delivery_id ou event ausente no webhook.' },
      400,
    );
  }

  if (
    settings.ENCRIPTA_SITE_ID &&
    envelope.site_id &&
    envelope.site_id.toLowerCase() !== settings.ENCRIPTA_SITE_ID.toLowerCase()
  ) {
    return jsonResponse(
      { ok: false, delivery_id: deliveryId, error: 'site_id no JSON não corresponde à conexão configurada.' },
      403,
    );
  }

  // 5. Garantia de Idempotência via webhook_inbox_log
  const existingDelivery = await getWebhookDelivery(env.DB, deliveryId);
  if (
    existingDelivery &&
    existingDelivery.http_status_returned >= 200 &&
    existingDelivery.http_status_returned < 300
  ) {
    return jsonResponse({ ok: true, delivery_id: deliveryId, duplicate: true }, 200);
  }

  // 6. Roteamento de eventos canônicos
  const origin = new URL(request.url).origin;

  try {
    switch (event) {
      case 'integration.ping': {
        return logAndReply(
          { ok: true, delivery_id: deliveryId },
          200,
          deliveryId,
          event,
          envelopeSiteId,
        );
      }

      case 'product.upserted':
      case 'product.stock_price_updated': {
        const data = envelope.data as unknown as EncriptaWebhookProductData;
        const product = data?.product;
        if (!product || !product.id || !product.slug) {
          return logAndReply(
            { ok: false, delivery_id: deliveryId, error: 'Payload de produto sem id ou slug.' },
            400,
            deliveryId,
            event,
            envelopeSiteId,
            'Payload de produto inválido',
          );
        }

        const upsertRes = await upsertCanonicalProduct(env.DB, product, nowIso);
        const publicationUrl = `${origin}/produto/${encodeURIComponent(product.slug)}`;

        return logAndReply(
          {
            ok: true,
            delivery_id: deliveryId,
            external_product_id: product.id,
            publication_url: publicationUrl,
            ...(upsertRes.applied ? {} : { ignored_stale: true }),
          },
          200,
          deliveryId,
          event,
          envelopeSiteId,
        );
      }

      case 'product.deleted': {
        const data = envelope.data as unknown as EncriptaWebhookDeletedData;
        if (!data?.id) {
          return logAndReply(
            { ok: false, delivery_id: deliveryId, error: 'Payload product.deleted sem id.' },
            400,
            deliveryId,
            event,
            envelopeSiteId,
            'ID ausente em product.deleted',
          );
        }

        await softDeleteProduct(env.DB, data.id, data.deleted_at || nowIso);
        return logAndReply(
          {
            ok: true,
            delivery_id: deliveryId,
            external_product_id: data.id,
          },
          200,
          deliveryId,
          event,
          envelopeSiteId,
        );
      }

      case 'catalog.full_sync': {
        const data = envelope.data as unknown as EncriptaWebhookFullSyncData;
        const products = Array.isArray(data?.products) ? data.products : [];
        const batchRes = await upsertCanonicalProductsBatch(env.DB, products, nowIso);

        return logAndReply(
          {
            ok: true,
            delivery_id: deliveryId,
            synced_count: batchRes.applied,
          },
          200,
          deliveryId,
          event,
          envelopeSiteId,
        );
      }

      default: {
        return logAndReply(
          { ok: false, delivery_id: deliveryId, error: `Evento não suportado: ${event}` },
          400,
          deliveryId,
          event,
          envelopeSiteId,
          `Evento não suportado: ${event}`,
        );
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno ao processar webhook.';
    return logAndReply(
      { ok: false, delivery_id: deliveryId, error: message },
      500,
      deliveryId,
      event,
      envelopeSiteId,
      message,
    );
  }
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleCatalogWebhook(request, env);
};

export const onRequestGet: PagesFunction<PagesEnv> = async () => {
  return jsonResponse({ ok: false, error: 'Método não permitido. Utilize POST para webhooks Encripta.' }, 405);
};

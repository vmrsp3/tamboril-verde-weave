import {
  CheckoutPaymentInfo,
  CheckoutPaymentResponse,
  EncriptaOrderPayload,
  PaymentTransactionStatus,
} from '../../../src/types/encripta';
import { computeHmacSha256Hex, timingSafeEqualStr } from '../../_lib/crypto';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';
import { sha256Hex } from './orders';

interface IncomingCreatePaymentBody {
  orderId?: string;
  accessToken?: string;
  method?: string;
  installments?: number;
}

interface StoredOrderForPaymentRow {
  order_id: string;
  access_token_hash: string;
  status: string;
  payment_method: string;
  payment_status: string;
  currency: string;
  total: number;
  installments: number;
  canonical_payload_json: string;
}

interface ExistingPaymentRow {
  id: string;
  order_id: string;
  provider: string;
  external_id: string | null;
  method: string;
  status: string;
  amount: number;
  pix_payload: string | null;
  qr_code_image: string | null;
  payment_url: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

function sanitizeSafeUrl(raw: unknown, allowDataImage = false): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (allowDataImage) {
    if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    if (/^[A-Za-z0-9+/=]{80,}$/.test(trimmed)) {
      return `data:image/png;base64,${trimmed}`;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export async function handleCreatePayment(request: Request, env: PagesEnv): Promise<Response> {
  let body: IncomingCreatePaymentBody;
  try {
    body = (await request.json()) as IncomingCreatePaymentBody;
  } catch {
    return jsonResponse({ ok: false, error: 'Corpo JSON inválido.' }, 400);
  }

  const orderId = String(body?.orderId || '').trim();
  const accessToken = String(body?.accessToken || request.headers.get('X-Order-Token') || '').trim();
  const method = String(body?.method || '').trim();

  if (!orderId || !accessToken) {
    return jsonResponse({ ok: false, error: 'orderId e accessToken são obrigatórios.' }, 400);
  }

  if (method !== 'pix' && method !== 'credit_card') {
    return jsonResponse({ ok: false, error: 'Método de pagamento inválido. Use pix ou credit_card.' }, 400);
  }

  const orderRow = await env.DB.prepare(
    `SELECT order_id, access_token_hash, status, payment_method, payment_status,
            currency, total, installments, canonical_payload_json
     FROM store_orders
     WHERE order_id = ?1
     LIMIT 1`,
  )
    .bind(orderId)
    .first<StoredOrderForPaymentRow>();

  if (!orderRow) {
    return jsonResponse({ ok: false, error: 'Pedido não encontrado.' }, 404);
  }

  const tokenHash = await sha256Hex(accessToken);
  if (!timingSafeEqualStr(tokenHash, orderRow.access_token_hash)) {
    return jsonResponse({ ok: false, error: 'Token de acesso ao pedido inválido.' }, 401);
  }

  if (orderRow.status === 'paid' || orderRow.payment_status === 'paid') {
    return jsonResponse({ ok: false, error: 'Este pedido já foi pago.' }, 409);
  }
  if (orderRow.status === 'cancelled') {
    return jsonResponse({ ok: false, error: 'Este pedido está cancelado.' }, 409);
  }

  // Valor autoritativo SEMPRE lido do D1 (nunca do frontend)
  const authoritativeAmount = Number(Number(orderRow.total).toFixed(2));
  const effectiveInstallments =
    method === 'credit_card'
      ? Math.min(10, Math.max(1, Math.floor(Number(body.installments ?? orderRow.installments ?? 1))))
      : 1;

  // Idempotência: reaproveita cobrança pendente válida já gerada para (order_id, method)
  const existingPayment = await env.DB.prepare(
    `SELECT id, order_id, provider, external_id, method, status, amount,
            pix_payload, qr_code_image, payment_url, expires_at, created_at, updated_at
     FROM order_payments
     WHERE order_id = ?1 AND method = ?2 AND status IN ('pending', 'awaiting_gateway_config')
     ORDER BY created_at DESC
     LIMIT 1`,
  )
    .bind(orderId, method)
    .first<ExistingPaymentRow>();

  if (existingPayment) {
    const expiresMs = existingPayment.expires_at ? Date.parse(existingPayment.expires_at) : NaN;
    const isNotExpired = !existingPayment.expires_at || !Number.isFinite(expiresMs) || expiresMs > Date.now();
    if (isNotExpired) {
      const reusedPayment: CheckoutPaymentInfo = {
        id: existingPayment.id,
        order_id: existingPayment.order_id,
        provider: existingPayment.provider,
        external_id: existingPayment.external_id,
        method: existingPayment.method === 'credit_card' ? 'credit_card' : 'pix',
        status: existingPayment.status as PaymentTransactionStatus,
        amount: Number(existingPayment.amount),
        currency: orderRow.currency,
        pix_payload: existingPayment.pix_payload,
        qr_code_image: existingPayment.qr_code_image,
        payment_url: existingPayment.payment_url,
        expires_at: existingPayment.expires_at,
        created_at: existingPayment.created_at,
        updated_at: existingPayment.updated_at,
      };
      const resp: CheckoutPaymentResponse = {
        ok: true,
        mode: existingPayment.provider === 'manual_atelier' ? 'assisted_fallback' : 'gateway',
        reused: true,
        payment: reusedPayment,
      };
      return jsonResponse(resp, 200);
    }
  }

  const settings = await getAllSettings(env.DB, env);
  const nowIso = new Date().toISOString();
  const paymentId = `pay_${crypto.randomUUID()}`;
  const providerApiUrl = settings.PAYMENT_PROVIDER_API_URL.trim();

  // Sem gateway configurado: fallback assistido honesto (NUNCA gera PIX fictício)
  if (!providerApiUrl) {
    await env.DB.prepare(
      `INSERT INTO order_payments (
        id, order_id, provider, external_id, method, status, amount,
        pix_payload, qr_code_image, payment_url, expires_at, created_at, updated_at
      ) VALUES (?1, ?2, 'manual_atelier', NULL, ?3, 'awaiting_gateway_config', ?4, NULL, NULL, NULL, NULL, ?5, ?5)`,
    )
      .bind(paymentId, orderId, method, authoritativeAmount, nowIso)
      .run();

    await env.DB.prepare(
      `UPDATE store_orders
       SET payment_method = ?2,
           installments = ?3,
           payment_status = 'awaiting_gateway_config',
           updated_at = ?4
       WHERE order_id = ?1`,
    )
      .bind(orderId, method, effectiveInstallments, nowIso)
      .run();

    const fallbackResp: CheckoutPaymentResponse = {
      ok: true,
      mode: 'assisted_fallback',
      payment: {
        id: paymentId,
        order_id: orderId,
        provider: 'manual_atelier',
        external_id: null,
        method,
        status: 'awaiting_gateway_config',
        amount: authoritativeAmount,
        currency: orderRow.currency,
        pix_payload: null,
        qr_code_image: null,
        payment_url: null,
        expires_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      },
    };
    return jsonResponse(fallbackResp, 200);
  }

  let canonicalOrder: Partial<EncriptaOrderPayload> = {};
  try {
    canonicalOrder = JSON.parse(orderRow.canonical_payload_json) as Partial<EncriptaOrderPayload>;
  } catch {
    canonicalOrder = {};
  }

  const origin = new URL(request.url).origin;
  const providerName = settings.PAYMENT_PROVIDER_NAME.trim() || 'encripta_gateway';
  const gatewayPayload = {
    order_id: orderId,
    payment_id: paymentId,
    amount: authoritativeAmount,
    currency: orderRow.currency,
    method,
    installments: effectiveInstallments,
    customer: canonicalOrder.customer ?? null,
    items: canonicalOrder.items ?? [],
    webhook_url: `${origin}/api/webhooks/payments`,
    site_id: settings.ENCRIPTA_SITE_ID || null,
    org_id: settings.ENCRIPTA_ORG_ID || null,
  };

  const rawGatewayBody = JSON.stringify(gatewayPayload);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const apiKey = settings.PAYMENT_PROVIDER_API_KEY || settings.ENCRIPTA_CATALOG_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }
  if (settings.ENCRIPTA_SITE_ID) {
    headers['X-Encripta-Site-Id'] = settings.ENCRIPTA_SITE_ID;
  }
  const signingSecret =
    settings.PAYMENT_WEBHOOK_SIGNING_SECRET || settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET;
  if (signingSecret) {
    const ts = String(Math.floor(Date.now() / 1000));
    const sigHex = await computeHmacSha256Hex(signingSecret, `${ts}.${rawGatewayBody}`);
    headers['X-Encripta-Timestamp'] = ts;
    headers['X-Encripta-Signature'] = `v1=${sigHex}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  let gatewayJson: Record<string, unknown>;
  try {
    const gatewayRes = await fetch(providerApiUrl, {
      method: 'POST',
      headers,
      body: rawGatewayBody,
      signal: controller.signal,
    });

    if (!gatewayRes.ok) {
      console.error(`[CreatePayment] Gateway retornou HTTP ${gatewayRes.status}.`);
      return jsonResponse(
        { ok: false, error: 'Não foi possível gerar a cobrança no gateway no momento.' },
        502,
      );
    }

    gatewayJson = (await gatewayRes.json()) as Record<string, unknown>;
  } catch (err) {
    console.error('[CreatePayment] Falha ao comunicar com gateway de pagamento:', err);
    return jsonResponse(
      { ok: false, error: 'Serviço de pagamento temporariamente indisponível.' },
      502,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const nested =
    gatewayJson.payment && typeof gatewayJson.payment === 'object'
      ? (gatewayJson.payment as Record<string, unknown>)
      : gatewayJson.data && typeof gatewayJson.data === 'object'
        ? (gatewayJson.data as Record<string, unknown>)
        : gatewayJson;

  const externalIdRaw = nested.external_id ?? nested.externalId ?? nested.id ?? nested.charge_id;
  const externalId = typeof externalIdRaw === 'string' && externalIdRaw.trim() ? externalIdRaw.trim() : null;

  const pixPayloadRaw = nested.pix_payload ?? nested.pixPayload ?? nested.pixCopyPaste ?? nested.qr_code_text ?? nested.emv;
  const pixPayload = typeof pixPayloadRaw === 'string' && pixPayloadRaw.trim() ? pixPayloadRaw.trim() : null;

  const qrCodeImage = sanitizeSafeUrl(
    nested.qr_code_image ?? nested.qrCodeImage ?? nested.qr_code_base64 ?? nested.qrCode,
    true,
  );
  const paymentUrl = sanitizeSafeUrl(
    nested.payment_url ?? nested.paymentUrl ?? nested.checkout_url ?? nested.checkoutUrl,
    false,
  );

  const expiresRaw = nested.expires_at ?? nested.expiresAt ?? null;
  const expiresAt = typeof expiresRaw === 'string' && expiresRaw.trim() ? expiresRaw.trim() : null;

  const resolvedProviderRaw = nested.provider ?? providerName;
  const resolvedProvider =
    typeof resolvedProviderRaw === 'string' && resolvedProviderRaw.trim()
      ? resolvedProviderRaw.trim()
      : providerName;

  await env.DB.prepare(
    `INSERT INTO order_payments (
      id, order_id, provider, external_id, method, status, amount,
      pix_payload, qr_code_image, payment_url, expires_at, created_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, 'pending', ?6, ?7, ?8, ?9, ?10, ?11, ?11)`,
  )
    .bind(
      paymentId,
      orderId,
      resolvedProvider,
      externalId,
      method,
      authoritativeAmount,
      pixPayload,
      qrCodeImage,
      paymentUrl,
      expiresAt,
      nowIso,
    )
    .run();

  await env.DB.prepare(
    `UPDATE store_orders
     SET payment_method = ?2,
         installments = ?3,
         payment_status = 'pending',
         updated_at = ?4
     WHERE order_id = ?1`,
  )
    .bind(orderId, method, effectiveInstallments, nowIso)
    .run();

  const paymentResp: CheckoutPaymentResponse = {
    ok: true,
    mode: 'gateway',
    payment: {
      id: paymentId,
      order_id: orderId,
      provider: resolvedProvider,
      external_id: externalId,
      method,
      status: 'pending',
      amount: authoritativeAmount,
      currency: orderRow.currency,
      pix_payload: pixPayload,
      qr_code_image: qrCodeImage,
      payment_url: paymentUrl,
      expires_at: expiresAt,
      created_at: nowIso,
      updated_at: nowIso,
    },
  };

  return jsonResponse(paymentResp, 200);
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleCreatePayment(request, env);
};

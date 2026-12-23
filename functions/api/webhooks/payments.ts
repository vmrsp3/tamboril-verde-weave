import { EncriptaOrderPayload, PaymentTransactionStatus } from '../../../src/types/encripta';
import { timingSafeEqualStr, verifyEncriptaSignature } from '../../_lib/crypto';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';
import { dispatchCanonicalOrderToEncripta } from '../checkout/orders';

type WebhookPaymentNormalizedStatus = Exclude<PaymentTransactionStatus, 'awaiting_gateway_config'>;

interface PaymentWebhookPayload {
  event_id?: string;
  delivery_id?: string;
  id?: string;
  event?: string;
  provider?: string;
  order_id?: string;
  external_order_id?: string;
  external_id?: string;
  payment_id?: string;
  status?: string;
  paid_at?: string;
  data?: {
    order_id?: string;
    external_order_id?: string;
    external_id?: string;
    payment_id?: string;
    status?: string;
    provider?: string;
    paid_at?: string;
  };
}

interface StoreOrderForWebhookRow {
  order_id: string;
  status: string;
  payment_status: string;
  canonical_payload_json: string;
  encripta_op_sync_status: string;
  encripta_sync_attempts: number;
  paid_at: string | null;
}

interface OrderPaymentLookupRow {
  id: string;
  order_id: string;
  provider: string;
  external_id: string | null;
}

function normalizeWebhookStatus(raw: string | undefined): WebhookPaymentNormalizedStatus | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (['paid', 'approved', 'confirmed', 'received', 'payment.paid', 'payment.confirmed'].includes(s)) {
    return 'paid';
  }
  if (['failed', 'refused', 'declined', 'rejected', 'payment.failed'].includes(s)) {
    return 'failed';
  }
  if (['expired', 'overdue', 'payment.expired'].includes(s)) {
    return 'expired';
  }
  if (['refunded', 'chargeback', 'cancelled', 'canceled', 'payment.refunded'].includes(s)) {
    return 'refunded';
  }
  if (['pending', 'waiting', 'processing', 'payment.pending'].includes(s)) {
    return 'pending';
  }
  return null;
}

export async function handlePaymentWebhook(request: Request, env: PagesEnv): Promise<Response> {
  const nowIso = new Date().toISOString();

  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({ ok: false, error: 'Falha ao ler corpo da requisição.' }, 400);
  }

  const settings = await getAllSettings(env.DB, env);

  // 1. Token adicional opcional (header customizado, X-Payment-Token ou Authorization: Bearer)
  const expectedToken =
    settings.PAYMENT_WEBHOOK_AUTH_TOKEN || settings.ENCRIPTA_WEBHOOK_AUTH_TOKEN;
  if (expectedToken) {
    const customHeader = settings.ENCRIPTA_WEBHOOK_CUSTOM_HEADER_NAME.trim();
    const customValue = customHeader ? request.headers.get(customHeader) || '' : '';
    const paymentTokenValue = request.headers.get('X-Payment-Token') || '';
    const authHeader = request.headers.get('Authorization') || '';

    const matched =
      (customHeader && timingSafeEqualStr(customValue, expectedToken)) ||
      (paymentTokenValue && timingSafeEqualStr(paymentTokenValue, expectedToken)) ||
      timingSafeEqualStr(authHeader, `Bearer ${expectedToken}`);

    if (!matched) {
      return jsonResponse({ ok: false, error: 'Token de autenticação do webhook inválido ou ausente.' }, 401);
    }
  }

  // 2. Validação obrigatória HMAC-SHA256 + anti-replay (<= 300s) sobre rawBody
  const signingSecret =
    settings.PAYMENT_WEBHOOK_SIGNING_SECRET || settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET;
  if (!signingSecret) {
    return jsonResponse(
      { ok: false, error: 'Segredo HMAC de pagamento não configurado no servidor.' },
      503,
    );
  }

  const sigCheck = await verifyEncriptaSignature({
    secret: signingSecret,
    timestampHeader:
      request.headers.get('X-Payment-Timestamp') || request.headers.get('X-Encripta-Timestamp'),
    rawBody,
    signatureHeader:
      request.headers.get('X-Payment-Signature') || request.headers.get('X-Encripta-Signature'),
  });

  if (!sigCheck.ok) {
    return jsonResponse(
      { ok: false, error: `Falha na validação HMAC/anti-replay (${sigCheck.reason}).` },
      401,
    );
  }

  // 3. Parse JSON seguro após validação da assinatura
  let body: PaymentWebhookPayload;
  try {
    body = JSON.parse(rawBody) as PaymentWebhookPayload;
  } catch {
    return jsonResponse({ ok: false, error: 'JSON inválido no corpo do webhook.' }, 400);
  }

  const nested = body.data && typeof body.data === 'object' ? body.data : {};
  const eventId = (
    request.headers.get('X-Payment-Event-Id') ||
    request.headers.get('X-Encripta-Delivery-Id') ||
    body.event_id ||
    body.delivery_id ||
    body.id ||
    ''
  ).trim();

  if (!eventId) {
    return jsonResponse({ ok: false, error: 'event_id ausente no webhook de pagamento.' }, 400);
  }

  const normalizedStatus = normalizeWebhookStatus(nested.status || body.status || body.event);
  if (!normalizedStatus) {
    return jsonResponse({ ok: false, error: 'Status de pagamento inválido ou ausente.' }, 400);
  }

  const provider =
    (nested.provider || body.provider || settings.PAYMENT_PROVIDER_NAME || 'encripta_gateway').trim();
  const externalId = (nested.external_id || body.external_id || '').trim() || null;
  let orderId = (
    nested.order_id ||
    nested.external_order_id ||
    body.order_id ||
    body.external_order_id ||
    ''
  ).trim();
  const paidAt = (nested.paid_at || body.paid_at || nowIso).trim();

  // 4. Checagem rápida de idempotência
  const existingEvent = await env.DB.prepare(
    'SELECT event_id FROM payment_webhook_events WHERE event_id = ?1 LIMIT 1',
  )
    .bind(eventId)
    .first<{ event_id: string }>();

  if (existingEvent) {
    return jsonResponse({ ok: true, event_id: eventId, duplicate: true }, 200);
  }

  let matchedPayment: OrderPaymentLookupRow | null = null;
  if (externalId) {
    matchedPayment = await env.DB.prepare(
      'SELECT id, order_id, provider, external_id FROM order_payments WHERE external_id = ?1 LIMIT 1',
    )
      .bind(externalId)
      .first<OrderPaymentLookupRow>();
    if (!orderId && matchedPayment?.order_id) {
      orderId = matchedPayment.order_id;
    }
  }

  if (!orderId) {
    return jsonResponse({ ok: false, error: 'order_id ou external_id correspondente não informado.' }, 400);
  }

  const orderRow = await env.DB.prepare(
    `SELECT order_id, status, payment_status, canonical_payload_json,
            encripta_op_sync_status, encripta_sync_attempts, paid_at
     FROM store_orders
     WHERE order_id = ?1
     LIMIT 1`,
  )
    .bind(orderId)
    .first<StoreOrderForWebhookRow>();

  if (!orderRow) {
    return jsonResponse({ ok: false, error: 'Pedido não encontrado.' }, 404);
  }

  // 5. Registro atômico de idempotência (UNIQUE event_id)
  try {
    await env.DB.prepare(
      `INSERT INTO payment_webhook_events (
        event_id, provider, order_id, external_id, payload_status, http_status_returned, received_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, 200, ?6)`,
    )
      .bind(eventId, provider, orderRow.order_id, externalId, normalizedStatus, nowIso)
      .run();
  } catch {
    return jsonResponse({ ok: true, event_id: eventId, duplicate: true }, 200);
  }

  // 6. Atualização de order_payments e store_orders (sem downgrade de pedido já pago, exceto refunded)
  const effectivePaidStatus =
    orderRow.payment_status === 'paid' && normalizedStatus !== 'refunded'
      ? 'paid'
      : normalizedStatus;

  const finalOrderStatus =
    effectivePaidStatus === 'paid'
      ? 'paid'
      : effectivePaidStatus === 'refunded'
        ? 'cancelled'
        : orderRow.status === 'paid'
          ? 'paid'
          : 'pending';

  if (matchedPayment) {
    await env.DB.prepare(
      `UPDATE order_payments
       SET status = ?2,
           updated_at = ?3
       WHERE id = ?1`,
    )
      .bind(matchedPayment.id, effectivePaidStatus, nowIso)
      .run();
  } else {
    const latestPayment = await env.DB.prepare(
      `SELECT id, order_id, provider, external_id
       FROM order_payments
       WHERE order_id = ?1
       ORDER BY created_at DESC
       LIMIT 1`,
    )
      .bind(orderRow.order_id)
      .first<OrderPaymentLookupRow>();

    if (latestPayment) {
      matchedPayment = latestPayment;
      await env.DB.prepare(
        `UPDATE order_payments
         SET status = ?2,
             external_id = COALESCE(external_id, ?3),
             updated_at = ?4
         WHERE id = ?1`,
      )
        .bind(latestPayment.id, effectivePaidStatus, externalId, nowIso)
        .run();
    }
  }

  await env.DB.prepare(
    `UPDATE store_orders
     SET status = ?2,
         payment_status = ?3,
         paid_at = CASE WHEN ?3 = 'paid' THEN COALESCE(paid_at, ?4) ELSE paid_at END,
         updated_at = ?5
     WHERE order_id = ?1`,
  )
    .bind(orderRow.order_id, finalOrderStatus, effectivePaidStatus, paidAt, nowIso)
    .run();

  // 7. Somente após confirmar paid no D1: dispara pedido pago ao Encripta para abertura de OP
  let opDispatchStatus = orderRow.encripta_op_sync_status;
  if (effectivePaidStatus === 'paid' && orderRow.encripta_op_sync_status !== 'synced') {
    const ordersUrl = settings.ENCRIPTA_ORDERS_WEBHOOK_URL.trim();
    if (!ordersUrl) {
      opDispatchStatus = 'local_only';
      await env.DB.prepare(
        `UPDATE store_orders
         SET encripta_op_sync_status = 'local_only',
             updated_at = ?2
         WHERE order_id = ?1`,
      )
        .bind(orderRow.order_id, nowIso)
        .run();
    } else {
      let updatedPayload: EncriptaOrderPayload | null = null;
      try {
        const parsed = JSON.parse(orderRow.canonical_payload_json) as EncriptaOrderPayload;
        updatedPayload = {
          ...parsed,
          status: 'paid',
          payment: {
            ...parsed.payment,
            status: 'paid',
            provider,
            provider_transaction_id: externalId ?? matchedPayment?.external_id ?? null,
            paid_at: orderRow.paid_at || paidAt,
          },
        };
      } catch {
        updatedPayload = null;
      }

      if (updatedPayload) {
        const dispatchRes = await dispatchCanonicalOrderToEncripta(updatedPayload, settings);
        const attempts = Number(orderRow.encripta_sync_attempts || 0) + 1;
        if (dispatchRes.ok) {
          opDispatchStatus = 'synced';
          await env.DB.prepare(
            `UPDATE store_orders
             SET canonical_payload_json = ?2,
                 encripta_op_sync_status = 'synced',
                 encripta_order_id = ?3,
                 encripta_sync_attempts = ?4,
                 encripta_last_error = NULL,
                 encripta_synced_at = ?5,
                 updated_at = ?5
             WHERE order_id = ?1`,
          )
            .bind(
              orderRow.order_id,
              JSON.stringify(updatedPayload),
              dispatchRes.encriptaOrderId ?? null,
              attempts,
              nowIso,
            )
            .run();
        } else {
          opDispatchStatus = 'retry_pending';
          console.error(
            `[PaymentWebhook] Falha ao disparar OP do pedido ${orderRow.order_id} no Encripta: ${dispatchRes.error || dispatchRes.status}`,
          );
          await env.DB.prepare(
            `UPDATE store_orders
             SET canonical_payload_json = ?2,
                 encripta_op_sync_status = 'retry_pending',
                 encripta_sync_attempts = ?3,
                 encripta_last_error = ?4,
                 updated_at = ?5
             WHERE order_id = ?1`,
          )
            .bind(
              orderRow.order_id,
              JSON.stringify(updatedPayload),
              attempts,
              (dispatchRes.error || 'Erro ao abrir OP no Encripta').slice(0, 300),
              nowIso,
            )
            .run();
        }
      }
    }
  }

  return jsonResponse(
    {
      ok: true,
      event_id: eventId,
      order_id: orderRow.order_id,
      status: finalOrderStatus,
      payment_status: effectivePaidStatus,
      op_dispatch_status: opDispatchStatus,
    },
    200,
  );
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handlePaymentWebhook(request, env);
};

export const onRequestGet: PagesFunction<PagesEnv> = async () => {
  return jsonResponse(
    { ok: false, error: 'Método não permitido. Utilize POST para webhooks de pagamento.' },
    405,
  );
};

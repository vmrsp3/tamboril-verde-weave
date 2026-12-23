import { describe, it, expect, vi, afterEach } from 'vitest';
import { upsertCanonicalProduct } from '../functions/_lib/catalogStore';
import { computeHmacSha256Hex, verifyEncriptaSignature } from '../functions/_lib/crypto';
import { PagesEnv } from '../functions/_lib/env';
import { saveSettingsPatch } from '../functions/_lib/settings';
import { handleCreateOrder, handleGetOrderStatus } from '../functions/api/checkout/orders';
import { handleCreatePayment } from '../functions/api/checkout/payments';
import { handleShippingQuote } from '../functions/api/shipping/quote';
import { handlePaymentWebhook } from '../functions/api/webhooks/payments';
import { createTestD1Database } from './helpers/mockD1';

const MASTER_KEY = 'chave-mestra-super-secreta-aes-256-gcm';
const SITE_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';
const WEBHOOK_SECRET = 'enc_whsec_pay_test_2026';

async function seedHeavyTable(db: D1Database) {
  await upsertCanonicalProduct(db, {
    id: 'mesa-raiz-1',
    slug: 'mesa-raiz-tamboril',
    sku: 'TAMB-MESA-01',
    gtin: null,
    type: 'product',
    name: 'Mesa Raiz Tamboril',
    description: 'Mesa em madeira maciça.',
    brand: 'TamborilArt',
    status: 'active',
    featured: true,
    display_order: 1,
    search_keywords: [],
    updated_at: '2026-12-22T12:00:00.000Z',
    price: 4000,
    compare_at_price: null,
    currency: 'BRL',
    in_stock: true,
    stock_qty: 3,
    category: null,
    subcategory: null,
    attributes: [],
    // Cubagem: (100 * 80 * 180) / 6000 = 240 kg > peso real 30 kg
    dimensions: {
      weight: 30,
      weight_unit: 'KG',
      width: 100,
      height: 80,
      depth: 180,
      dimension_unit: 'CM',
    },
    media: { cover_url: null, images: [], videos: [] },
  });
}

function buildSignedWebhookRequest(
  rawBody: string,
  secret: string,
  options: { ts?: number; signatureOverride?: string; eventIdHeader?: string } = {},
): Promise<Request> {
  const ts = options.ts ?? Math.floor(Date.now() / 1000);
  return computeHmacSha256Hex(secret, `${ts}.${rawBody}`).then((hex) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Payment-Timestamp': String(ts),
      'X-Payment-Signature': options.signatureOverride ?? `v1=${hex}`,
    };
    if (options.eventIdHeader) {
      headers['X-Payment-Event-Id'] = options.eventIdHeader;
    }
    return new Request('https://site.local/api/webhooks/payments', {
      method: 'POST',
      headers,
      body: rawBody,
    });
  });
}

describe('Frete Server-Side, Pagamentos e Disparo de OP (PLANO-015)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('POST /api/shipping/quote usa peso/cubagem reais do D1, fallback estimated e pickup R$ 0', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: MASTER_KEY };
    await seedHeavyTable(db);
    await saveSettingsPatch(db, env, {
      ENCRIPTA_SHIPPING_ORIGIN_ZIP: '76200000',
    });

    const req = new Request('https://site.local/api/shipping/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cep: '01001-000',
        items: [{ productId: 'mesa-raiz-1', quantity: 1, weightKg: 0.1 }],
      }),
    });

    const res = await handleShippingQuote(req, env);
    expect(res.status).toBe(200);
    const json = await res.json();

    expect(json.ok).toBe(true);
    expect(json.originZip).toBe('76200000');
    expect(json.destinationZip).toBe('01001000');
    expect(json.billableWeightKg).toBe(240);
    expect(json.quoteType).toBe('estimated');
    // SP (01xxx) base 390 + (240 - 20) * 4.5 = 390 + 990 = 1380
    expect(json.quotes[0]).toMatchObject({
      serviceId: 'carrier_specialized',
      price: 1380,
      quoteType: 'estimated',
    });
    expect(json.quotes[1]).toMatchObject({
      serviceId: 'pickup_at_atelier',
      price: 0,
      quoteType: 'pickup',
    });
  });

  it('POST /api/shipping/quote usa provedor externo (provider) e cai para fallback local em HTTP 500', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: MASTER_KEY };
    await seedHeavyTable(db);
    await saveSettingsPatch(db, env, {
      SHIPPING_PROVIDER_API_URL: 'https://frete.exemplo.com/quote',
      SHIPPING_PROVIDER_API_KEY: 'ship_secret_key_01',
    });

    vi.stubGlobal('fetch', async () => {
      return new Response(
        JSON.stringify({
          quotes: [
            {
              service_id: 'rod_express',
              service_name: 'Rodoviário Dedicado',
              carrier_name: 'Transportadora Parceira',
              price: 890.5,
              estimated_days_min: 4,
              estimated_days_max: 6,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const okRes = await handleShippingQuote(
      new Request('https://site.local/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cep: '01001000', items: [{ productId: 'mesa-raiz-1', quantity: 1 }] }),
      }),
      env,
    );
    const okJson = await okRes.json();
    expect(okJson.quoteType).toBe('provider');
    expect(okJson.quotes[0]).toMatchObject({
      serviceId: 'rod_express',
      price: 890.5,
      quoteType: 'provider',
    });
    expect(okJson.quotes[1].serviceId).toBe('pickup_at_atelier');

    // Simula indisponibilidade externa -> fallback local automático
    vi.stubGlobal('fetch', async () => new Response('Erro interno', { status: 500 }));
    const fallbackRes = await handleShippingQuote(
      new Request('https://site.local/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cep: '01001000', items: [{ productId: 'mesa-raiz-1', quantity: 1 }] }),
      }),
      env,
    );
    const fallbackJson = await fallbackRes.json();
    expect(fallbackJson.quoteType).toBe('estimated');
    expect(fallbackJson.quotes[0].price).toBe(1380);
  });

  it('fluxo completo Pix: recálculo server-side, D1 awaiting_payment, cobrança via D1, idempotência do webhook e OP pós-paid', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: MASTER_KEY };
    await seedHeavyTable(db);
    await saveSettingsPatch(db, env, {
      ENCRIPTA_API_BASE_URL: 'https://demo.supabase.co/functions/v1/site-catalog-api',
      ENCRIPTA_SITE_ID: SITE_ID,
      ENCRIPTA_ORG_ID: ORG_ID,
      ENCRIPTA_CATALOG_API_KEY: 'enc_cat_flow_01',
      ENCRIPTA_WEBHOOK_SIGNING_SECRET: WEBHOOK_SECRET,
      ENCRIPTA_ORDERS_WEBHOOK_URL: 'https://demo.supabase.co/functions/v1/ecommerce-webhook',
      PAYMENT_PROVIDER_API_URL: 'https://gateway.exemplo.com/charges',
      PAYMENT_PROVIDER_NAME: 'encripta_gateway',
    });

    const encriptaCalls: Array<Record<string, unknown>> = [];
    const gatewayPayloads: Array<Record<string, unknown>> = [];

    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (url.includes('gateway.exemplo.com/charges')) {
        const payload = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
        gatewayPayloads.push(payload);
        return new Response(
          JSON.stringify({
            external_id: 'chg_pix_123',
            pix_payload: '00020126580014BR.GOV.BCB.PIX0136test-pix-payload',
            qr_code_image: 'https://gateway.exemplo.com/qr/chg_pix_123.png',
            expires_at: '2027-01-01T12:00:00.000Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('ecommerce-webhook')) {
        encriptaCalls.push(JSON.parse(String(init?.body || '{}')) as Record<string, unknown>);
        return new Response(JSON.stringify({ ok: true, order_id: 'enc-op-900' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ valid: false, reason: 'not_found' }), { status: 200 });
    });

    // 1. Cliente tenta adulterar preço e frete para R$ 0,01 via F12
    const orderRes = await handleCreateOrder(
      new Request('https://site.local/api/checkout/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: 'PED-2026-FLOW01',
          paymentMethod: 'pix',
          subtotal: 0.01,
          shippingCost: 0.01,
          total: 0.02,
          customer: {
            fullName: 'Cliente Real',
            document: '00000000000',
            email: 'cliente@exemplo.com',
            phone: '64999999999',
            address: {
              zipCode: '01001000',
              street: 'Praça da Sé',
              number: '10',
              neighborhood: 'Sé',
              city: 'São Paulo',
              state: 'SP',
            },
          },
          shipping: { serviceId: 'carrier_specialized', carrierName: 'Falsa', price: 0.01 },
          items: [{ productId: 'mesa-raiz-1', name: 'Falso', quantity: 1, unitPrice: 0.01 }],
        }),
      }),
      env,
    );

    expect(orderRes.status).toBe(200);
    const orderJson = await orderRes.json();
    expect(orderJson.access_token).toBeTruthy();
    expect(orderJson.encripta_sync_status).toBe('awaiting_payment');
    expect(orderJson.summary).toEqual({
      subtotal: 4000,
      discount_total: 0,
      shipping_total: 1380,
      total: 5380,
      currency: 'BRL',
      status: 'pending',
      payment_status: 'pending',
      shipping_quote_type: 'estimated',
    });
    // NÃO deve ter disparado OP para Encripta antes do pagamento!
    expect(encriptaCalls).toHaveLength(0);

    // 2. GET /api/checkout/orders sem token falha (400), token errado falha (401), válido retorna sem PII
    const noTokenRes = await handleGetOrderStatus(
      new Request('https://site.local/api/checkout/orders?orderId=PED-2026-FLOW01'),
      env,
    );
    expect(noTokenRes.status).toBe(400);

    const badTokenRes = await handleGetOrderStatus(
      new Request('https://site.local/api/checkout/orders?orderId=PED-2026-FLOW01&token=invalido'),
      env,
    );
    expect(badTokenRes.status).toBe(401);

    // 3. Cria cobrança Pix (total deve vir estritamente do D1 = 5380)
    const payRes1 = await handleCreatePayment(
      new Request('https://site.local/api/checkout/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: 'PED-2026-FLOW01',
          accessToken: orderJson.access_token,
          method: 'pix',
          amount: 1, // ignorado
        }),
      }),
      env,
    );
    expect(payRes1.status).toBe(200);
    const payJson1 = await payRes1.json();
    expect(payJson1.mode).toBe('gateway');
    expect(payJson1.payment.amount).toBe(5380);
    expect(payJson1.payment.pix_payload).toBe('00020126580014BR.GOV.BCB.PIX0136test-pix-payload');
    expect(gatewayPayloads[0].amount).toBe(5380);

    // Clique duplo reaproveita cobrança pendente
    const payRes2 = await handleCreatePayment(
      new Request('https://site.local/api/checkout/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: 'PED-2026-FLOW01',
          accessToken: orderJson.access_token,
          method: 'pix',
        }),
      }),
      env,
    );
    const payJson2 = await payRes2.json();
    expect(payJson2.reused).toBe(true);
    expect(gatewayPayloads).toHaveLength(1);

    // 4. Webhook sem assinatura válida / expirado é rejeitado (401)
    const webhookBody = JSON.stringify({
      event_id: 'evt_pay_001',
      external_id: 'chg_pix_123',
      order_id: 'PED-2026-FLOW01',
      status: 'paid',
      provider: 'encripta_gateway',
    });

    const badSigReq = await buildSignedWebhookRequest(webhookBody, WEBHOOK_SECRET, {
      signatureOverride: `v1=${'0'.repeat(64)}`,
    });
    expect((await handlePaymentWebhook(badSigReq, env)).status).toBe(401);

    const expiredReq = await buildSignedWebhookRequest(webhookBody, WEBHOOK_SECRET, {
      ts: Math.floor(Date.now() / 1000) - 400,
    });
    expect((await handlePaymentWebhook(expiredReq, env)).status).toBe(401);
    expect(encriptaCalls).toHaveLength(0);

    // 5. Webhook válido confirma paid no D1 e abre OP no Encripta
    const validReq = await buildSignedWebhookRequest(webhookBody, WEBHOOK_SECRET);
    const whRes1 = await handlePaymentWebhook(validReq, env);
    expect(whRes1.status).toBe(200);
    const whJson1 = await whRes1.json();
    expect(whJson1).toMatchObject({
      ok: true,
      order_id: 'PED-2026-FLOW01',
      status: 'paid',
      payment_status: 'paid',
      op_dispatch_status: 'synced',
    });
    expect(encriptaCalls).toHaveLength(1);
    expect(encriptaCalls[0].status).toBe('paid');
    expect((encriptaCalls[0].payment as { status: string }).status).toBe('paid');
    expect(encriptaCalls[0].total).toBe(5380);

    // 6. Reentrega idempotente do mesmo event_id NÃO dispara Encripta duas vezes
    const dupReq = await buildSignedWebhookRequest(webhookBody, WEBHOOK_SECRET);
    const whRes2 = await handlePaymentWebhook(dupReq, env);
    expect(whRes2.status).toBe(200);
    expect(await whRes2.json()).toMatchObject({ ok: true, duplicate: true });
    expect(encriptaCalls).toHaveLength(1);

    // 7. GET status confirma paid sem expor PII
    const statusRes = await handleGetOrderStatus(
      new Request(
        `https://site.local/api/checkout/orders?orderId=PED-2026-FLOW01&token=${orderJson.access_token}`,
      ),
      env,
    );
    expect(statusRes.status).toBe(200);
    const statusJson = await statusRes.json();
    expect(statusJson.status).toBe('paid');
    expect(statusJson.payment_status).toBe('paid');
    expect(statusJson.customer).toBeUndefined();
    expect(statusJson.canonical_payload_json).toBeUndefined();
  });

  it('fallback assistido sem gateway não gera PIX falso e falha no Encripta pós-paid marca retry_pending sem perder venda', async () => {
    const db = createTestD1Database();
    const env: PagesEnv = { DB: db, SITE_ENCRYPTION_KEY: MASTER_KEY };
    await seedHeavyTable(db);
    await saveSettingsPatch(db, env, {
      ENCRIPTA_WEBHOOK_SIGNING_SECRET: WEBHOOK_SECRET,
      ENCRIPTA_ORDERS_WEBHOOK_URL: 'https://demo.supabase.co/functions/v1/ecommerce-webhook',
      PAYMENT_PROVIDER_API_URL: '',
    });

    vi.stubGlobal('fetch', async (url: string) => {
      if (url.includes('ecommerce-webhook')) {
        return new Response('Upstream error', { status: 500 });
      }
      return new Response('{}', { status: 200 });
    });

    const orderRes = await handleCreateOrder(
      new Request('https://site.local/api/checkout/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: 'PED-2026-RETRY01',
          paymentMethod: 'credit_card',
          installments: 6,
          customer: {
            fullName: 'Maria',
            document: '00000000000',
            email: 'maria@exemplo.com',
            phone: '64999999999',
            address: {
              zipCode: '76200000',
              street: 'Av Principal',
              number: '100',
              neighborhood: 'Centro',
              city: 'Iporá',
              state: 'GO',
            },
          },
          shipping: { serviceId: 'pickup_at_atelier', carrierName: 'Ateliê', price: 0 },
          items: [{ productId: 'mesa-raiz-1', name: 'Mesa', quantity: 1, unitPrice: 4000 }],
        }),
      }),
      env,
    );
    const orderJson = await orderRes.json();
    expect(orderJson.summary.shipping_total).toBe(0);
    expect(orderJson.summary.total).toBe(4000);

    // Sem gateway configurado -> fallback assistido sem PIX/URL fictícios
    const payRes = await handleCreatePayment(
      new Request('https://site.local/api/checkout/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: 'PED-2026-RETRY01',
          accessToken: orderJson.access_token,
          method: 'pix',
        }),
      }),
      env,
    );
    const payJson = await payRes.json();
    expect(payJson.mode).toBe('assisted_fallback');
    expect(payJson.payment.pix_payload).toBeNull();
    expect(payJson.payment.payment_url).toBeNull();

    // Webhook confirma paid mas Encripta retorna 500 -> salva retry_pending sem perder venda
    const paidBody = JSON.stringify({
      event_id: 'evt_retry_001',
      order_id: 'PED-2026-RETRY01',
      status: 'paid',
    });
    const whRes = await handlePaymentWebhook(
      await buildSignedWebhookRequest(paidBody, WEBHOOK_SECRET),
      env,
    );
    expect(whRes.status).toBe(200);
    expect(await whRes.json()).toMatchObject({
      ok: true,
      status: 'paid',
      payment_status: 'paid',
      op_dispatch_status: 'retry_pending',
    });

    const row = await db
      .prepare(
        'SELECT status, payment_status, encripta_op_sync_status, encripta_sync_attempts FROM store_orders WHERE order_id = ?1',
      )
      .bind('PED-2026-RETRY01')
      .first<{
        status: string;
        payment_status: string;
        encripta_op_sync_status: string;
        encripta_sync_attempts: number;
      }>();

    expect(row).toEqual({
      status: 'paid',
      payment_status: 'paid',
      encripta_op_sync_status: 'retry_pending',
      encripta_sync_attempts: 1,
    });

    // Evento de estorno (refunded) cancela pedido posteriormente
    const refundBody = JSON.stringify({
      event_id: 'evt_refund_001',
      order_id: 'PED-2026-RETRY01',
      status: 'refunded',
    });
    const refundRes = await handlePaymentWebhook(
      await buildSignedWebhookRequest(refundBody, WEBHOOK_SECRET),
      env,
    );
    expect(await refundRes.json()).toMatchObject({
      ok: true,
      status: 'cancelled',
      payment_status: 'refunded',
    });

    // Confirma assinatura helper importada
    const validCheck = await verifyEncriptaSignature({
      secret: WEBHOOK_SECRET,
      timestampHeader: String(Math.floor(Date.now() / 1000)),
      rawBody: refundBody,
      signatureHeader: `v1=${await computeHmacSha256Hex(WEBHOOK_SECRET, `${Math.floor(Date.now() / 1000)}.${refundBody}`)}`,
    });
    expect(validCheck.ok).toBe(true);
  });
});

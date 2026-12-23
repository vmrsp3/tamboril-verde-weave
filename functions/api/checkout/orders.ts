import {
  CheckoutOrderResponse,
  CheckoutOrderStatusResponse,
  CheckoutOrderSummary,
  CheckoutPaymentInfo,
  CouponValidateItem,
  CouponValidateResponse,
  EncriptaOpSyncStatus,
  EncriptaOrderItemPayload,
  EncriptaOrderPayload,
  EncriptaSettingsMap,
  PaymentTransactionStatus,
  ShippingQuoteType,
} from '../../../src/types/encripta';
import { getCatalogProductByIdOrSlug, getCatalogStats } from '../../_lib/catalogStore';
import { computeHmacSha256Hex, timingSafeEqualStr } from '../../_lib/crypto';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';
import { quoteShippingServerSide } from '../shipping/quote';

const ALLOWED_PAYMENT_METHODS = ['pix', 'credit_card', 'concierge_whatsapp'] as const;
const textEncoder = new TextEncoder();

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

export function generateAccessTokenHex(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return bytesToHex(bytes);
}

export async function dispatchCanonicalOrderToEncripta(
  payload: EncriptaOrderPayload,
  settings: EncriptaSettingsMap,
): Promise<{ ok: boolean; status: number; encriptaOrderId: string | null; error?: string }> {
  const ordersUrlRaw = settings.ENCRIPTA_ORDERS_WEBHOOK_URL.trim();
  if (!ordersUrlRaw) {
    return { ok: false, status: 0, encriptaOrderId: null, error: 'ENCRIPTA_ORDERS_WEBHOOK_URL não configurada.' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  try {
    const targetUrl = new URL(ordersUrlRaw);
    if (settings.ENCRIPTA_ORG_ID && !targetUrl.searchParams.has('org_id')) {
      targetUrl.searchParams.set('org_id', settings.ENCRIPTA_ORG_ID);
    }

    const rawBody = JSON.stringify(payload);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (settings.ENCRIPTA_CATALOG_API_KEY) {
      headers['X-API-Key'] = settings.ENCRIPTA_CATALOG_API_KEY;
    }
    if (settings.ENCRIPTA_SITE_ID) {
      headers['X-Encripta-Site-Id'] = settings.ENCRIPTA_SITE_ID;
    }
    if (settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET) {
      const ts = String(Math.floor(Date.now() / 1000));
      const sigHex = await computeHmacSha256Hex(
        settings.ENCRIPTA_WEBHOOK_SIGNING_SECRET,
        `${ts}.${rawBody}`,
      );
      headers['X-Encripta-Timestamp'] = ts;
      headers['X-Encripta-Signature'] = `v1=${sigHex}`;
    }

    const upstreamRes = await fetch(targetUrl.toString(), {
      method: 'POST',
      headers,
      body: rawBody,
      signal: controller.signal,
    });

    if (upstreamRes.ok) {
      let upstreamJson: { id?: string; order_id?: string } = {};
      try {
        upstreamJson = (await upstreamRes.json()) as { id?: string; order_id?: string };
      } catch {
        upstreamJson = {};
      }
      return {
        ok: true,
        status: upstreamRes.status,
        encriptaOrderId: upstreamJson.order_id || upstreamJson.id || payload.id,
      };
    }

    return {
      ok: false,
      status: upstreamRes.status,
      encriptaOrderId: null,
      error: `HTTP ${upstreamRes.status}`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro de rede ao enviar pedido ao Encripta.';
    return {
      ok: false,
      status: 0,
      encriptaOrderId: null,
      error: msg.slice(0, 300),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface IncomingCheckoutOrderInput {
  id?: string;
  orderNumber?: string;
  createdAt?: string;
  status?: string;
  paymentMethod: string;
  installments?: number;
  notes?: string | null;
  couponCode?: string | null;
  couponDiscount?: number;
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  customer: {
    fullName: string;
    document: string;
    email: string;
    phone: string;
    address: {
      zipCode: string;
      street: string;
      number: string;
      complement?: string;
      neighborhood: string;
      city: string;
      state: string;
    };
    notes?: string;
  };
  shipping: {
    serviceId?: string;
    serviceName?: string;
    carrierName: string;
    price: number;
    estimatedDaysMax?: number;
    estimatedDaysMin?: number;
  };
  items: Array<{
    productId: string;
    sku?: string | null;
    name: string;
    variantId?: string | null;
    variantTitle?: string | null;
    quantity: number;
    unitPrice: number;
  }>;
}

export function buildCanonicalOrderPayload(
  input: IncomingCheckoutOrderInput,
  options: { siteId?: string; currency?: string } = {},
): EncriptaOrderPayload {
  const nowIso = input.createdAt || new Date().toISOString();
  const orderId = input.orderNumber || input.id || `PED-${new Date().getFullYear()}-${Date.now()}`;

  const rawItems = Array.isArray(input.items) ? input.items : [];
  const computedSubtotal = rawItems.reduce(
    (sum, item) => sum + Number(item.unitPrice) * Number(item.quantity),
    0,
  );
  const cleanSubtotal = Number(Math.max(0, computedSubtotal).toFixed(2));
  const totalDiscount = Number(Math.min(cleanSubtotal, Math.max(0, Number(input.discount || 0))).toFixed(2));
  const shippingCost = Number(Math.max(0, Number(input.shippingCost ?? input.shipping?.price ?? 0)).toFixed(2));
  const finalTotal = Number(Math.max(0, cleanSubtotal - totalDiscount + shippingCost).toFixed(2));

  const canonicalItems: EncriptaOrderItemPayload[] = rawItems.map((item) => {
    const qty = Math.max(1, Math.floor(Number(item.quantity)));
    const unitPrice = Number(Number(item.unitPrice).toFixed(2));
    const lineGross = unitPrice * qty;
    const ratio = cleanSubtotal > 0 ? lineGross / cleanSubtotal : 0;
    const itemDiscount = Number((totalDiscount * ratio).toFixed(2));
    const itemTotal = Number(Math.max(0, lineGross - itemDiscount).toFixed(2));
    const desc = item.variantTitle ? `${item.name} (${item.variantTitle})` : item.name;

    return {
      product_id: item.productId,
      external_product_id: item.productId,
      variant_id: item.variantId ?? null,
      sku: item.sku ?? null,
      description: desc,
      quantity: qty,
      unit_price: unitPrice,
      discount: itemDiscount,
      total: itemTotal,
    };
  });

  // Nunca aceita status "paid" vindo do navegador; confirmação financeira pertence ao gateway/ERP.
  const installments =
    input.paymentMethod === 'credit_card'
      ? Math.min(10, Math.max(1, Math.floor(Number(input.installments || 1))))
      : 1;

  return {
    id: orderId,
    external_order_id: orderId,
    source_platform: 'SITE:tamboril-art',
    site_id: options.siteId || null,
    status: 'pending',
    currency: options.currency || 'BRL',
    created_at: nowIso,
    customer: {
      name: input.customer.fullName.trim(),
      cpf_cnpj: (input.customer.document || '').trim(),
      email: input.customer.email.trim(),
      phone: (input.customer.phone || '').trim(),
    },
    shipping_address: {
      recipient_name: input.customer.fullName.trim(),
      zip_code: (input.customer.address.zipCode || '').replace(/\D/g, ''),
      street: (input.customer.address.street || '').trim(),
      number: (input.customer.address.number || '').trim(),
      complement: input.customer.address.complement?.trim() || null,
      neighborhood: (input.customer.address.neighborhood || '').trim(),
      city: (input.customer.address.city || '').trim(),
      state: (input.customer.address.state || '').trim(),
      country: 'BR',
    },
    shipping: {
      method: input.shipping.serviceId || input.shipping.serviceName || 'carrier_specialized',
      carrier: input.shipping.carrierName || 'Transportadora Especializada',
      cost: shippingCost,
      estimated_days: Number(input.shipping.estimatedDaysMax || input.shipping.estimatedDaysMin || 7),
      tracking_code: null,
    },
    payment: {
      method: input.paymentMethod,
      status: 'pending',
      provider: input.paymentMethod === 'concierge_whatsapp' ? 'whatsapp_concierge' : 'tamboril_storefront',
      provider_transaction_id: null,
      installments,
      paid_at: null,
    },
    coupon_code: input.couponCode ? input.couponCode.trim().toUpperCase() : null,
    subtotal: cleanSubtotal,
    discount_total: totalDiscount,
    shipping_total: shippingCost,
    total: finalTotal,
    notes: input.notes || input.customer.notes || null,
    items: canonicalItems,
  };
}

export async function handleCreateOrder(request: Request, env: PagesEnv): Promise<Response> {
  let body: IncomingCheckoutOrderInput;
  try {
    body = (await request.json()) as IncomingCheckoutOrderInput;
  } catch {
    return jsonResponse({ ok: false, error: 'Corpo JSON inválido.' }, 400);
  }

  if (
    !body?.customer?.fullName?.trim() ||
    !body?.customer?.email?.trim() ||
    !body?.customer?.address ||
    !Array.isArray(body?.items) ||
    body.items.length === 0 ||
    body.items.length > 50
  ) {
    return jsonResponse({ ok: false, error: 'Dados obrigatórios do pedido ausentes ou inválidos.' }, 400);
  }

  if (
    !ALLOWED_PAYMENT_METHODS.includes(
      body.paymentMethod as (typeof ALLOWED_PAYMENT_METHODS)[number],
    )
  ) {
    return jsonResponse({ ok: false, error: 'Forma de pagamento inválida.' }, 400);
  }

  const rawShippingCost = Number(body.shippingCost ?? body.shipping?.price ?? 0);
  if (!Number.isFinite(rawShippingCost) || rawShippingCost < 0) {
    return jsonResponse({ ok: false, error: 'Valor de frete inválido.' }, 400);
  }

  const cleanZip = String(body.customer.address.zipCode || '').replace(/\D/g, '');
  if (cleanZip.length !== 8) {
    return jsonResponse({ ok: false, error: 'CEP de entrega inválido. Informe 8 dígitos.' }, 400);
  }

  for (const item of body.items) {
    if (!item?.productId || typeof item.productId !== 'string') {
      return jsonResponse({ ok: false, error: 'Identificador de item inválido.' }, 400);
    }
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      return jsonResponse({ ok: false, error: 'Quantidade de item inválida.' }, 400);
    }
  }

  const settings = await getAllSettings(env.DB, env);
  const stats = await getCatalogStats(env.DB);
  const isIntegratedCatalog = Boolean(
    settings.ENCRIPTA_ORDERS_WEBHOOK_URL.trim() ||
      settings.ENCRIPTA_API_BASE_URL.trim() ||
      stats.activeProducts > 0,
  );

  const resolvedItems: IncomingCheckoutOrderInput['items'] = [];
  let serverSubtotal = 0;
  let serverDiscount = 0;
  let validatedCouponCode: string | null = null;
  let shippingCost = 0;
  let resolvedShipping: IncomingCheckoutOrderInput['shipping'] = body.shipping;
  let shippingQuoteType: ShippingQuoteType = 'estimated';

  if (isIntegratedCatalog) {
    const couponItems: CouponValidateItem[] = [];

    for (const item of body.items) {
      const qty = Math.floor(Number(item.quantity));
      const dbProduct = await getCatalogProductByIdOrSlug(env.DB, item.productId);
      if (!dbProduct) {
        return jsonResponse(
          { ok: false, error: 'Um ou mais itens do carrinho não estão mais disponíveis no catálogo.' },
          400,
        );
      }

      if (item.variantId) {
        const matchedVariant = (dbProduct.variants || []).find(
          (v) =>
            v.variant_id === item.variantId &&
            v.status !== 'archived' &&
            v.status !== 'inactive',
        );
        if (!matchedVariant) {
          return jsonResponse(
            { ok: false, error: 'A variação selecionada não está mais disponível no catálogo.' },
            400,
          );
        }
        if (
          !matchedVariant.in_stock ||
          (typeof matchedVariant.stock_qty === 'number' && matchedVariant.stock_qty < qty)
        ) {
          return jsonResponse(
            { ok: false, error: 'Estoque insuficiente para a variação selecionada.' },
            409,
          );
        }

        const authoritativePrice = Number(matchedVariant.price);
        resolvedItems.push({
          productId: dbProduct.id,
          sku: matchedVariant.sku || dbProduct.sku,
          name: dbProduct.name,
          variantId: matchedVariant.variant_id,
          variantTitle: matchedVariant.title,
          quantity: qty,
          unitPrice: authoritativePrice,
        });
        serverSubtotal += authoritativePrice * qty;
        couponItems.push({
          product_id: dbProduct.id,
          variant_id: matchedVariant.variant_id,
          category_id: dbProduct.category?.id ?? null,
          quantity: qty,
          unit_price: authoritativePrice,
        });
      } else {
        if (
          !dbProduct.in_stock ||
          (typeof dbProduct.stock_qty === 'number' && dbProduct.stock_qty < qty)
        ) {
          return jsonResponse(
            { ok: false, error: 'Um ou mais itens estão indisponíveis em estoque.' },
            409,
          );
        }

        const authoritativePrice = Number(dbProduct.price);
        resolvedItems.push({
          productId: dbProduct.id,
          sku: dbProduct.sku,
          name: dbProduct.name,
          variantId: null,
          variantTitle: null,
          quantity: qty,
          unitPrice: authoritativePrice,
        });
        serverSubtotal += authoritativePrice * qty;
        couponItems.push({
          product_id: dbProduct.id,
          variant_id: null,
          category_id: dbProduct.category?.id ?? null,
          quantity: qty,
          unit_price: authoritativePrice,
        });
      }
    }

    serverSubtotal = Number(serverSubtotal.toFixed(2));

    // Revalidação server-side obrigatória do frete (nunca confia no shippingCost vindo do cliente)
    const shippingResult = await quoteShippingServerSide(env.DB, settings, {
      cep: cleanZip,
      items: resolvedItems.map((i) => ({
        productId: i.productId,
        variantId: i.variantId ?? null,
        quantity: i.quantity,
      })),
    });

    const requestedServiceId = body.shipping?.serviceId;
    const matchedQuote =
      requestedServiceId === 'pickup_at_atelier'
        ? shippingResult.quotes.find((q) => q.serviceId === 'pickup_at_atelier')
        : shippingResult.quotes.find((q) => q.serviceId === requestedServiceId) ||
          shippingResult.quotes[0];

    const selectedQuote = matchedQuote || shippingResult.quotes[0];
    shippingCost = Number(Number(selectedQuote.price).toFixed(2));
    shippingQuoteType = selectedQuote.quoteType;
    resolvedShipping = {
      serviceId: selectedQuote.serviceId,
      serviceName: selectedQuote.serviceName,
      carrierName: selectedQuote.carrierName,
      price: shippingCost,
      estimatedDaysMin: selectedQuote.estimatedDaysMin,
      estimatedDaysMax: selectedQuote.estimatedDaysMax,
    };

    // Revalidação server-side obrigatória do cupom — nunca aceita desconto enviado pelo cliente
    const candidateCoupon = (body.couponCode || '').trim().toUpperCase();
    if (candidateCoupon) {
      const explicitPromotionsUrl = settings.ENCRIPTA_PROMOTIONS_API_URL.trim();
      const basePullUrl = settings.ENCRIPTA_API_BASE_URL.trim().replace(/\/+$/, '');
      const promotionsUrl =
        explicitPromotionsUrl || (basePullUrl ? `${basePullUrl}/v1/promotions/validate` : '');

      if (promotionsUrl) {
        try {
          const promoHeaders: Record<string, string> = {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          };
          if (settings.ENCRIPTA_CATALOG_API_KEY) {
            promoHeaders['X-API-Key'] = settings.ENCRIPTA_CATALOG_API_KEY;
          }
          if (settings.ENCRIPTA_SITE_ID) {
            promoHeaders['X-Encripta-Site-Id'] = settings.ENCRIPTA_SITE_ID;
          }

          const promoRes = await fetch(promotionsUrl, {
            method: 'POST',
            headers: promoHeaders,
            body: JSON.stringify({
              code: candidateCoupon,
              order_value: serverSubtotal,
              customer_key: body.customer.document || body.customer.email || null,
              items: couponItems,
            }),
          });

          if (promoRes.ok) {
            const promoData = (await promoRes.json()) as Partial<CouponValidateResponse>;
            if (promoData.valid === true) {
              const rawDisc = Number(promoData.discount_amount ?? 0);
              if (Number.isFinite(rawDisc) && rawDisc > 0) {
                serverDiscount = Number(Math.min(serverSubtotal, rawDisc).toFixed(2));
                validatedCouponCode = candidateCoupon;
              }
            }
          }
        } catch (err) {
          console.error('[CreateOrder] Falha ao revalidar cupom server-side:', err);
          serverDiscount = 0;
          validatedCouponCode = null;
        }
      }
    }
  } else {
    // Modo exclusivamente local (sem integração Encripta configurada nem produtos no D1)
    for (const item of body.items) {
      const unitPrice = Number(item.unitPrice);
      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return jsonResponse({ ok: false, error: 'Preço de item inválido.' }, 400);
      }
      const qty = Math.floor(Number(item.quantity));
      resolvedItems.push({ ...item, quantity: qty, unitPrice: Number(unitPrice.toFixed(2)) });
      serverSubtotal += unitPrice * qty;
    }
    serverSubtotal = Number(serverSubtotal.toFixed(2));
    const localDisc = Number(body.discount ?? 0);
    serverDiscount = Number.isFinite(localDisc)
      ? Number(Math.min(serverSubtotal, Math.max(0, localDisc)).toFixed(2))
      : 0;
    validatedCouponCode = body.couponCode ? body.couponCode.trim().toUpperCase() : null;

    const shippingResult = await quoteShippingServerSide(env.DB, settings, {
      cep: cleanZip,
      items: resolvedItems.map((i) => ({
        productId: i.productId,
        variantId: i.variantId ?? null,
        quantity: i.quantity,
      })),
    });
    const requestedServiceId = body.shipping?.serviceId;
    const selectedQuote =
      requestedServiceId === 'pickup_at_atelier'
        ? shippingResult.quotes.find((q) => q.serviceId === 'pickup_at_atelier') || shippingResult.quotes[0]
        : shippingResult.quotes.find((q) => q.serviceId === requestedServiceId) || shippingResult.quotes[0];
    shippingCost = Number(Number(selectedQuote.price).toFixed(2));
    shippingQuoteType = selectedQuote.quoteType;
    resolvedShipping = {
      serviceId: selectedQuote.serviceId,
      serviceName: selectedQuote.serviceName,
      carrierName: selectedQuote.carrierName,
      price: shippingCost,
      estimatedDaysMin: selectedQuote.estimatedDaysMin,
      estimatedDaysMax: selectedQuote.estimatedDaysMax,
    };
  }

  const sanitizedInput: IncomingCheckoutOrderInput = {
    ...body,
    status: 'pending',
    couponCode: validatedCouponCode,
    couponDiscount: serverDiscount,
    subtotal: serverSubtotal,
    discount: serverDiscount,
    shippingCost,
    shipping: resolvedShipping,
    total: Number(Math.max(0, serverSubtotal - serverDiscount + shippingCost).toFixed(2)),
    items: resolvedItems,
  };

  const canonicalPayload = buildCanonicalOrderPayload(sanitizedInput, {
    siteId: settings.ENCRIPTA_SITE_ID || undefined,
    currency: settings.ENCRIPTA_STORE_CURRENCY || 'BRL',
  });

  // Garante unicidade do identificador do pedido no D1
  const existingOrder = await env.DB.prepare('SELECT order_id FROM store_orders WHERE order_id = ?1')
    .bind(canonicalPayload.id)
    .first<{ order_id: string }>();
  if (existingOrder) {
    return jsonResponse({ ok: false, error: 'Número de pedido já registrado.' }, 409);
  }

  const nowIso = new Date().toISOString();
  const accessToken = generateAccessTokenHex();
  const accessTokenHash = await sha256Hex(accessToken);
  const ordersUrlRaw = settings.ENCRIPTA_ORDERS_WEBHOOK_URL.trim();

  let opSyncStatus: EncriptaOpSyncStatus =
    body.paymentMethod === 'concierge_whatsapp'
      ? ordersUrlRaw
        ? 'pending'
        : 'mock_local'
      : 'awaiting_payment';
  let encriptaOrderId: string | null = null;
  let dispatchWarning: string | undefined;

  await env.DB.prepare(
    `INSERT INTO store_orders (
      order_id, access_token_hash, status, payment_method, payment_status,
      currency, subtotal, discount_total, shipping_total, total, installments,
      shipping_service_id, shipping_quote_type, canonical_payload_json,
      encripta_op_sync_status, encripta_order_id, encripta_sync_attempts,
      encripta_last_error, encripta_synced_at, paid_at, created_at, updated_at
    ) VALUES (
      ?1, ?2, 'pending', ?3, 'pending',
      ?4, ?5, ?6, ?7, ?8, ?9,
      ?10, ?11, ?12,
      ?13, NULL, 0,
      NULL, NULL, NULL, ?14, ?14
    )`,
  )
    .bind(
      canonicalPayload.id,
      accessTokenHash,
      body.paymentMethod,
      canonicalPayload.currency,
      canonicalPayload.subtotal,
      canonicalPayload.discount_total,
      canonicalPayload.shipping_total,
      canonicalPayload.total,
      canonicalPayload.payment.installments,
      resolvedShipping.serviceId ?? null,
      shippingQuoteType,
      JSON.stringify(canonicalPayload),
      opSyncStatus,
      nowIso,
    )
    .run();

  // WhatsApp mantém envio imediato como pending; Pix/Cartão aguardam confirmação paid no webhook.
  if (body.paymentMethod === 'concierge_whatsapp' && ordersUrlRaw) {
    const dispatchRes = await dispatchCanonicalOrderToEncripta(canonicalPayload, settings);
    if (dispatchRes.ok) {
      opSyncStatus = 'synced';
      encriptaOrderId = dispatchRes.encriptaOrderId;
      await env.DB.prepare(
        `UPDATE store_orders
         SET encripta_op_sync_status = 'synced',
             encripta_order_id = ?2,
             encripta_sync_attempts = 1,
             encripta_last_error = NULL,
             encripta_synced_at = ?3,
             updated_at = ?3
         WHERE order_id = ?1`,
      )
        .bind(canonicalPayload.id, encriptaOrderId ?? null, nowIso)
        .run();
    } else {
      console.error(`[CreateOrder] Webhook upstream falhou (${dispatchRes.error || dispatchRes.status}).`);
      opSyncStatus = 'pending';
      dispatchWarning = 'Pedido registrado; sincronização comercial pendente.';
      await env.DB.prepare(
        `UPDATE store_orders
         SET encripta_op_sync_status = 'pending',
             encripta_sync_attempts = 1,
             encripta_last_error = ?2,
             updated_at = ?3
         WHERE order_id = ?1`,
      )
        .bind(canonicalPayload.id, (dispatchRes.error || 'Falha de envio').slice(0, 300), nowIso)
        .run();
    }
  }

  const summary: CheckoutOrderSummary = {
    subtotal: canonicalPayload.subtotal,
    discount_total: canonicalPayload.discount_total,
    shipping_total: canonicalPayload.shipping_total,
    total: canonicalPayload.total,
    currency: canonicalPayload.currency,
    status: canonicalPayload.status,
    payment_status: 'pending',
    shipping_quote_type: shippingQuoteType,
  };

  const responsePayload: CheckoutOrderResponse = {
    ok: true,
    id: canonicalPayload.id,
    access_token: accessToken,
    encripta_sync_status: opSyncStatus,
    encripta_order_id: encriptaOrderId,
    summary,
    ...(dispatchWarning ? { error: dispatchWarning } : {}),
  };

  return jsonResponse(responsePayload, 200);
}

interface StoreOrderStatusRow {
  order_id: string;
  access_token_hash: string;
  status: string;
  payment_method: string;
  payment_status: string;
  currency: string;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total: number;
  installments: number;
  shipping_quote_type: string | null;
  encripta_op_sync_status: string;
  paid_at: string | null;
  updated_at: string;
}

interface OrderPaymentRow {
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

export async function handleGetOrderStatus(request: Request, env: PagesEnv): Promise<Response> {
  const url = new URL(request.url);
  const orderId = (url.searchParams.get('orderId') || url.searchParams.get('id') || '').trim();
  const token = (
    url.searchParams.get('token') ||
    request.headers.get('X-Order-Token') ||
    ''
  ).trim();

  if (!orderId || !token) {
    return jsonResponse({ ok: false, error: 'Identificador do pedido e token são obrigatórios.' }, 400);
  }

  const orderRow = await env.DB.prepare(
    `SELECT order_id, access_token_hash, status, payment_method, payment_status, currency,
            subtotal, discount_total, shipping_total, total, installments, shipping_quote_type,
            encripta_op_sync_status, paid_at, updated_at
     FROM store_orders
     WHERE order_id = ?1
     LIMIT 1`,
  )
    .bind(orderId)
    .first<StoreOrderStatusRow>();

  if (!orderRow) {
    return jsonResponse({ ok: false, error: 'Pedido não encontrado.' }, 404);
  }

  const providedHash = await sha256Hex(token);
  if (!timingSafeEqualStr(providedHash, orderRow.access_token_hash)) {
    return jsonResponse({ ok: false, error: 'Token de acesso ao pedido inválido.' }, 401);
  }

  const paymentRow = await env.DB.prepare(
    `SELECT id, order_id, provider, external_id, method, status, amount,
            pix_payload, qr_code_image, payment_url, expires_at, created_at, updated_at
     FROM order_payments
     WHERE order_id = ?1
     ORDER BY created_at DESC
     LIMIT 1`,
  )
    .bind(orderId)
    .first<OrderPaymentRow>();

  const payment: CheckoutPaymentInfo | null = paymentRow
    ? {
        id: paymentRow.id,
        order_id: paymentRow.order_id,
        provider: paymentRow.provider,
        external_id: paymentRow.external_id,
        method: paymentRow.method === 'credit_card' ? 'credit_card' : 'pix',
        status: paymentRow.status as PaymentTransactionStatus,
        amount: Number(paymentRow.amount),
        currency: orderRow.currency,
        pix_payload: paymentRow.pix_payload,
        qr_code_image: paymentRow.qr_code_image,
        payment_url: paymentRow.payment_url,
        expires_at: paymentRow.expires_at,
        created_at: paymentRow.created_at,
        updated_at: paymentRow.updated_at,
      }
    : null;

  const statusResp: CheckoutOrderStatusResponse = {
    ok: true,
    order_id: orderRow.order_id,
    status: orderRow.status,
    payment_status: orderRow.payment_status,
    payment_method: orderRow.payment_method,
    installments: Number(orderRow.installments || 1),
    subtotal: Number(orderRow.subtotal),
    discount_total: Number(orderRow.discount_total),
    shipping_total: Number(orderRow.shipping_total),
    total: Number(orderRow.total),
    currency: orderRow.currency,
    shipping_quote_type: (orderRow.shipping_quote_type as ShippingQuoteType | null) ?? null,
    encripta_op_sync_status: orderRow.encripta_op_sync_status as EncriptaOpSyncStatus,
    paid_at: orderRow.paid_at,
    updated_at: orderRow.updated_at,
    payment,
  };

  return jsonResponse(statusResp, 200);
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleCreateOrder(request, env);
};

export const onRequestGet: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleGetOrderStatus(request, env);
};

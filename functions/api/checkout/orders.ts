import {
  CheckoutOrderResponse,
  CheckoutOrderSummary,
  CouponValidateItem,
  CouponValidateResponse,
  EncriptaOrderItemPayload,
  EncriptaOrderPayload,
} from '../../../src/types/encripta';
import { getCatalogProductByIdOrSlug, getCatalogStats } from '../../_lib/catalogStore';
import { computeHmacSha256Hex } from '../../_lib/crypto';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';

const ALLOWED_PAYMENT_METHODS = ['pix', 'credit_card', 'concierge_whatsapp'] as const;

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
  const shippingCost = Number(rawShippingCost.toFixed(2));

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
  }

  const sanitizedInput: IncomingCheckoutOrderInput = {
    ...body,
    status: 'pending',
    couponCode: validatedCouponCode,
    couponDiscount: serverDiscount,
    subtotal: serverSubtotal,
    discount: serverDiscount,
    shippingCost,
    total: Number(Math.max(0, serverSubtotal - serverDiscount + shippingCost).toFixed(2)),
    items: resolvedItems,
  };

  const canonicalPayload = buildCanonicalOrderPayload(sanitizedInput, {
    siteId: settings.ENCRIPTA_SITE_ID || undefined,
    currency: settings.ENCRIPTA_STORE_CURRENCY || 'BRL',
  });

  const summary: CheckoutOrderSummary = {
    subtotal: canonicalPayload.subtotal,
    discount_total: canonicalPayload.discount_total,
    shipping_total: canonicalPayload.shipping_total,
    total: canonicalPayload.total,
    currency: canonicalPayload.currency,
    status: canonicalPayload.status,
  };

  const ordersUrlRaw = settings.ENCRIPTA_ORDERS_WEBHOOK_URL.trim();
  if (!ordersUrlRaw) {
    const localResp: CheckoutOrderResponse = {
      ok: true,
      id: canonicalPayload.id,
      encripta_sync_status: 'mock_local',
      encripta_order_id: null,
      summary,
    };
    return jsonResponse(localResp, 200);
  }

  try {
    const targetUrl = new URL(ordersUrlRaw);
    if (settings.ENCRIPTA_ORG_ID && !targetUrl.searchParams.has('org_id')) {
      targetUrl.searchParams.set('org_id', settings.ENCRIPTA_ORG_ID);
    }

    const rawBody = JSON.stringify(canonicalPayload);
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
    });

    if (upstreamRes.ok) {
      let upstreamJson: { id?: string; order_id?: string } = {};
      try {
        upstreamJson = (await upstreamRes.json()) as { id?: string; order_id?: string };
      } catch {
        upstreamJson = {};
      }
      const syncedResp: CheckoutOrderResponse = {
        ok: true,
        id: canonicalPayload.id,
        encripta_sync_status: 'synced',
        encripta_order_id: upstreamJson.order_id || upstreamJson.id || canonicalPayload.id,
        summary,
      };
      return jsonResponse(syncedResp, 200);
    }

    console.error(`[CreateOrder] Webhook upstream retornou HTTP ${upstreamRes.status}.`);
    const pendingResp: CheckoutOrderResponse = {
      ok: true,
      id: canonicalPayload.id,
      encripta_sync_status: 'pending',
      encripta_order_id: null,
      summary,
      error: 'Pedido registrado; sincronização comercial pendente.',
    };
    return jsonResponse(pendingResp, 200);
  } catch (err) {
    console.error('[CreateOrder] Falha ao enviar pedido ao webhook upstream:', err);
    const pendingResp: CheckoutOrderResponse = {
      ok: true,
      id: canonicalPayload.id,
      encripta_sync_status: 'pending',
      encripta_order_id: null,
      summary,
      error: 'Pedido registrado; sincronização comercial pendente.',
    };
    return jsonResponse(pendingResp, 200);
  }
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleCreateOrder(request, env);
};

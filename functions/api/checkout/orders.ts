import { CheckoutOrderResponse, EncriptaOrderItemPayload, EncriptaOrderPayload } from '../../../src/types/encripta';
import { computeHmacSha256Hex } from '../../_lib/crypto';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';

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
  const cleanSubtotal = Number(input.subtotal || 0);
  const totalDiscount = Number(input.discount || 0);
  const shippingCost = Number(input.shippingCost ?? input.shipping?.price ?? 0);
  const finalTotal = Number(input.total ?? Math.max(0, cleanSubtotal - totalDiscount + shippingCost));

  const canonicalItems: EncriptaOrderItemPayload[] = (input.items || []).map((item) => {
    const lineGross = Number(item.unitPrice) * Number(item.quantity);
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
      quantity: Number(item.quantity),
      unit_price: Number(item.unitPrice),
      discount: itemDiscount,
      total: itemTotal,
    };
  });

  const paymentStatus = input.status === 'paid' ? 'paid' : 'pending';
  const installments =
    input.paymentMethod === 'credit_card' ? Math.max(1, Number(input.installments || 1)) : 1;

  return {
    id: orderId,
    external_order_id: orderId,
    source_platform: 'SITE:tamboril-art',
    site_id: options.siteId || null,
    status: input.status || 'pending',
    currency: options.currency || 'BRL',
    created_at: nowIso,
    customer: {
      name: input.customer.fullName,
      cpf_cnpj: input.customer.document,
      email: input.customer.email,
      phone: input.customer.phone,
    },
    shipping_address: {
      recipient_name: input.customer.fullName,
      zip_code: input.customer.address.zipCode.replace(/\D/g, ''),
      street: input.customer.address.street,
      number: input.customer.address.number,
      complement: input.customer.address.complement || null,
      neighborhood: input.customer.address.neighborhood,
      city: input.customer.address.city,
      state: input.customer.address.state,
      country: 'BR',
    },
    shipping: {
      method: input.shipping.serviceId || input.shipping.serviceName || 'carrier_specialized',
      carrier: input.shipping.carrierName,
      cost: shippingCost,
      estimated_days: Number(input.shipping.estimatedDaysMax || input.shipping.estimatedDaysMin || 7),
      tracking_code: null,
    },
    payment: {
      method: input.paymentMethod,
      status: paymentStatus,
      provider: input.paymentMethod === 'concierge_whatsapp' ? 'whatsapp_concierge' : 'tamboril_storefront',
      provider_transaction_id: null,
      installments,
      paid_at: paymentStatus === 'paid' ? nowIso : null,
    },
    coupon_code: input.couponCode ? input.couponCode.trim().toUpperCase() : null,
    subtotal: Number(cleanSubtotal.toFixed(2)),
    discount_total: Number(totalDiscount.toFixed(2)),
    shipping_total: Number(shippingCost.toFixed(2)),
    total: Number(finalTotal.toFixed(2)),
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

  if (!body?.customer?.fullName || !body?.customer?.email || !Array.isArray(body?.items) || body.items.length === 0) {
    return jsonResponse({ ok: false, error: 'Dados obrigatórios do pedido ausentes.' }, 400);
  }

  const settings = await getAllSettings(env.DB, env);
  const canonicalPayload = buildCanonicalOrderPayload(body, {
    siteId: settings.ENCRIPTA_SITE_ID || undefined,
    currency: settings.ENCRIPTA_STORE_CURRENCY || 'BRL',
  });

  const ordersUrlRaw = settings.ENCRIPTA_ORDERS_WEBHOOK_URL.trim();
  if (!ordersUrlRaw) {
    const localResp: CheckoutOrderResponse = {
      ok: true,
      id: canonicalPayload.id,
      encripta_sync_status: 'mock_local',
      encripta_order_id: null,
      canonical_payload: canonicalPayload,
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
        canonical_payload: canonicalPayload,
      };
      return jsonResponse(syncedResp, 200);
    }

    const pendingResp: CheckoutOrderResponse = {
      ok: true,
      id: canonicalPayload.id,
      encripta_sync_status: 'pending',
      encripta_order_id: null,
      canonical_payload: canonicalPayload,
      error: `Webhook Encripta retornou HTTP ${upstreamRes.status}. Pedido mantido localmente.`,
    };
    return jsonResponse(pendingResp, 200);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao enviar pedido para o Encripta.';
    const pendingResp: CheckoutOrderResponse = {
      ok: true,
      id: canonicalPayload.id,
      encripta_sync_status: 'pending',
      encripta_order_id: null,
      canonical_payload: canonicalPayload,
      error: message,
    };
    return jsonResponse(pendingResp, 200);
  }
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleCreateOrder(request, env);
};

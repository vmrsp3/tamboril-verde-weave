import { CouponValidateRequest, CouponValidateResponse } from '../../../../src/types/encripta';
import { jsonResponse, PagesEnv } from '../../../_lib/env';
import { getAllSettings } from '../../../_lib/settings';

export async function handleValidateCoupon(request: Request, env: PagesEnv): Promise<Response> {
  let body: CouponValidateRequest;
  try {
    body = (await request.json()) as CouponValidateRequest;
  } catch {
    return jsonResponse({ error: 'Corpo JSON inválido.' }, 400);
  }

  const normalizedCode = (body.code || '').trim().toUpperCase();
  const orderValue = Number(body.order_value ?? 0);

  if (!normalizedCode || !Number.isFinite(orderValue) || orderValue < 0) {
    const invalidResp: CouponValidateResponse = {
      valid: false,
      reason: 'not_found',
      promotion_id: null,
      kind: null,
      discount_type: null,
      discount_value: 0,
      discount_amount: 0,
      min_order_value: null,
      expires_at: null,
    };
    return jsonResponse(invalidResp, 400);
  }

  const settings = await getAllSettings(env.DB, env);
  const explicitPromotionsUrl = settings.ENCRIPTA_PROMOTIONS_API_URL.trim();
  const basePullUrl = settings.ENCRIPTA_API_BASE_URL.trim().replace(/\/+$/, '');
  const promotionsUrl =
    explicitPromotionsUrl || (basePullUrl ? `${basePullUrl}/v1/promotions/validate` : '');

  if (!promotionsUrl) {
    const unconfiguredResp: CouponValidateResponse = {
      valid: false,
      reason: 'not_found',
      promotion_id: null,
      kind: null,
      discount_type: null,
      discount_value: 0,
      discount_amount: 0,
      min_order_value: null,
      expires_at: null,
    };
    return jsonResponse(unconfiguredResp, 200);
  }

  try {
    const forwardPayload: CouponValidateRequest = {
      code: normalizedCode,
      order_value: orderValue,
      customer_key: body.customer_key ?? null,
      items: Array.isArray(body.items) ? body.items : [],
    };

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

    const response = await fetch(promotionsUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(forwardPayload),
    });

    const data = (await response.json()) as Partial<CouponValidateResponse>;
    const normalized: CouponValidateResponse = {
      valid: Boolean(data.valid),
      reason: data.reason ?? (data.valid ? null : 'not_found'),
      promotion_id: data.promotion_id ?? null,
      kind: data.kind ?? null,
      discount_type: data.discount_type ?? null,
      discount_value: Number(data.discount_value ?? 0),
      discount_amount: Number(data.discount_amount ?? 0),
      min_order_value: data.min_order_value ?? null,
      expires_at: data.expires_at ?? null,
    };

    return jsonResponse(normalized, 200);
  } catch (err) {
    console.error('[CouponValidate] Falha ao consultar motor de promoções do Encripta:', err);
    return jsonResponse(
      {
        valid: false,
        reason: 'inactive',
        promotion_id: null,
        kind: null,
        discount_type: null,
        discount_value: 0,
        discount_amount: 0,
        min_order_value: null,
        expires_at: null,
      } satisfies CouponValidateResponse,
      200,
    );
  }
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleValidateCoupon(request, env);
};

import {
  CanonicalShippingQuote,
  EncriptaDimensions,
  EncriptaRemoteManifest,
  EncriptaSettingsMap,
  ShippingQuoteResponse,
  ShippingQuoteType,
} from '../../../src/types/encripta';
import {
  buildEstimatedShippingQuote,
  buildPickupShippingQuote,
  computeCubedWeightKg,
  isHeavyFurnitureDimensions,
  normalizeDimensionsCm,
  normalizeWeightKg,
} from '../../../src/lib/shippingDimensions';
import { getCacheMeta, getCatalogProductByIdOrSlug } from '../../_lib/catalogStore';
import { jsonResponse, PagesEnv } from '../../_lib/env';
import { getAllSettings } from '../../_lib/settings';

export { computeCubedWeightKg, normalizeWeightKg };

export interface ShippingQuoteItemInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
  weightKg?: number | null;
  dimensions?: EncriptaDimensions | null;
}

export interface QuoteShippingInput {
  cep: string;
  items?: ShippingQuoteItemInput[];
  weightKg?: number | null;
  dimensions?: EncriptaDimensions | null;
}

export interface QuoteShippingServerResult {
  originZip: string;
  destinationZip: string;
  totalWeightKg: number;
  totalCubicWeightKg: number;
  billableWeightKg: number;
  quoteType: ShippingQuoteType;
  quotes: CanonicalShippingQuote[];
}

export async function readCachedRemoteManifest(db: D1Database): Promise<EncriptaRemoteManifest | null> {
  try {
    const cached = await getCacheMeta(db, 'manifest');
    if (!cached?.manifest_json) return null;
    const parsed = JSON.parse(cached.manifest_json) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as EncriptaRemoteManifest) : null;
  } catch {
    return null;
  }
}

export async function hasExplicitSettingRow(db: D1Database, key: string): Promise<boolean> {
  try {
    const row = await db
      .prepare('SELECT value_encrypted FROM site_integration_settings WHERE key = ?1 LIMIT 1')
      .bind(key)
      .first<{ value_encrypted: string | null }>();
    return Boolean(row?.value_encrypted && row.value_encrypted.trim());
  } catch {
    return false;
  }
}

export async function resolveEffectiveOriginZip(
  db: D1Database,
  settings: EncriptaSettingsMap,
  remoteManifest?: EncriptaRemoteManifest | null,
): Promise<string> {
  const configuredClean = (settings.ENCRIPTA_SHIPPING_ORIGIN_ZIP || '').replace(/\D/g, '');
  const hasExplicit = await hasExplicitSettingRow(db, 'ENCRIPTA_SHIPPING_ORIGIN_ZIP');
  if (hasExplicit && configuredClean.length === 8) {
    return configuredClean;
  }

  const manifestZip = (remoteManifest?.shipping?.origin_zip || '').replace(/\D/g, '');
  if (manifestZip.length === 8) {
    return manifestZip;
  }

  return configuredClean.length === 8 ? configuredClean : '76200000';
}

export function resolveShippingProviderUrl(
  settings: EncriptaSettingsMap,
  remoteManifest?: EncriptaRemoteManifest | null,
): string {
  const explicitUrl = settings.SHIPPING_PROVIDER_API_URL.trim();
  if (explicitUrl) return explicitUrl;

  const baseUrl = settings.ENCRIPTA_API_BASE_URL.trim().replace(/\/+$/, '');
  const shippingMeta = remoteManifest?.shipping;
  const endpoint = shippingMeta?.quote_endpoint?.trim() || '';
  if (!baseUrl || shippingMeta?.enabled !== true || !endpoint) {
    return '';
  }

  if (endpoint.startsWith('https://') || endpoint.startsWith('http://')) {
    return endpoint;
  }

  return `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
}

function normalizeProviderQuotes(
  raw: unknown,
  defaultIsSpecialized: boolean,
): CanonicalShippingQuote[] {
  const candidateList = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Array.isArray((raw as { quotes?: unknown[] }).quotes)
        ? (raw as { quotes: unknown[] }).quotes
        : Array.isArray((raw as { data?: unknown[] }).data)
          ? (raw as { data: unknown[] }).data
          : []
      : [];

  const quotes: CanonicalShippingQuote[] = [];
  for (let i = 0; i < candidateList.length; i++) {
    const entry = candidateList[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const rawPrice = Number(obj.price ?? obj.cost ?? obj.value ?? NaN);
    if (!Number.isFinite(rawPrice) || rawPrice < 0) continue;

    const serviceId = String(obj.serviceId ?? obj.service_id ?? obj.id ?? `provider_${i + 1}`).trim();
    const serviceName = String(
      obj.serviceName ?? obj.service_name ?? obj.name ?? 'Transportadora Parceira',
    ).trim();
    const carrierName = String(
      obj.carrierName ?? obj.carrier_name ?? obj.carrier ?? 'Transportadora Parceira',
    ).trim();
    const rawMin = Number(obj.estimatedDaysMin ?? obj.estimated_days_min ?? obj.estimated_days ?? 5);
    const rawMax = Number(obj.estimatedDaysMax ?? obj.estimated_days_max ?? obj.estimated_days ?? rawMin);
    const daysMin = Number.isFinite(rawMin) && rawMin > 0 ? Math.round(rawMin) : 5;
    const daysMax = Number.isFinite(rawMax) && rawMax >= daysMin ? Math.round(rawMax) : daysMin;

    const isSpecializedFurniture =
      typeof obj.isSpecializedFurniture === 'boolean'
        ? obj.isSpecializedFurniture
        : typeof obj.is_specialized_furniture === 'boolean'
          ? obj.is_specialized_furniture
          : defaultIsSpecialized;

    quotes.push({
      serviceId,
      serviceName,
      price: Number(rawPrice.toFixed(2)),
      estimatedDaysMin: daysMin,
      estimatedDaysMax: daysMax,
      carrierName,
      isSpecializedFurniture,
      quoteType: serviceId === 'pickup_at_atelier' ? 'pickup' : 'provider',
    });
  }

  return quotes;
}

export async function quoteShippingServerSide(
  db: D1Database,
  settings: EncriptaSettingsMap,
  input: QuoteShippingInput,
): Promise<QuoteShippingServerResult> {
  const destinationZip = String(input.cep || '').replace(/\D/g, '');
  if (destinationZip.length !== 8) {
    throw new Error('CEP inválido. Deve conter 8 dígitos.');
  }

  const remoteManifest = await readCachedRemoteManifest(db);
  const originZip = await resolveEffectiveOriginZip(db, settings, remoteManifest);
  const items = Array.isArray(input.items) ? input.items : [];

  let totalWeightKg = 0;
  let totalCubicWeightKg = 0;
  let maxDimCm = 0;
  const resolvedItemsPayload: Array<{
    product_id: string;
    variant_id: string | null;
    quantity: number;
    weight_kg: number;
    width_cm: number;
    height_cm: number;
    depth_cm: number;
  }> = [];

  if (items.length > 0) {
    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
      const dbProduct = item.productId
        ? await getCatalogProductByIdOrSlug(db, item.productId)
        : null;

      let effectiveDims: EncriptaDimensions | null = null;
      if (dbProduct) {
        if (item.variantId) {
          const matchedVariant = (dbProduct.variants || []).find(
            (v) => v.variant_id === item.variantId,
          );
          effectiveDims = matchedVariant?.dimensions ?? dbProduct.dimensions ?? null;
        } else {
          effectiveDims = dbProduct.dimensions ?? null;
        }
      } else {
        effectiveDims = item.dimensions ?? null;
      }

      const dbWeight = normalizeWeightKg(effectiveDims, 0);
      const fallbackWeight = Number(item.weightKg ?? 0);
      const unitWeightKg =
        dbWeight > 0
          ? dbWeight
          : Number.isFinite(fallbackWeight) && fallbackWeight > 0
            ? fallbackWeight
            : 1;
      const dimsCm = normalizeDimensionsCm(effectiveDims);
      const unitCubicKg = computeCubedWeightKg(effectiveDims);

      totalWeightKg += unitWeightKg * qty;
      totalCubicWeightKg += unitCubicKg * qty;
      maxDimCm = Math.max(maxDimCm, dimsCm.maxDimCm);

      resolvedItemsPayload.push({
        product_id: dbProduct?.id || item.productId,
        variant_id: item.variantId ?? null,
        quantity: qty,
        weight_kg: Number(unitWeightKg.toFixed(3)),
        width_cm: Number(dimsCm.widthCm.toFixed(2)),
        height_cm: Number(dimsCm.heightCm.toFixed(2)),
        depth_cm: Number(dimsCm.depthCm.toFixed(2)),
      });
    }
  } else {
    const dimWeight = normalizeWeightKg(input.dimensions, 0);
    const inputWeight = Number(input.weightKg ?? 0);
    totalWeightKg =
      dimWeight > 0
        ? dimWeight
        : Number.isFinite(inputWeight) && inputWeight > 0
          ? inputWeight
          : 1;
    const dimsCm = normalizeDimensionsCm(input.dimensions);
    totalCubicWeightKg = computeCubedWeightKg(input.dimensions);
    maxDimCm = dimsCm.maxDimCm;

    if (dimsCm.widthCm > 0 && dimsCm.heightCm > 0 && dimsCm.depthCm > 0) {
      resolvedItemsPayload.push({
        product_id: 'single-item',
        variant_id: null,
        quantity: 1,
        weight_kg: Number(totalWeightKg.toFixed(3)),
        width_cm: Number(dimsCm.widthCm.toFixed(2)),
        height_cm: Number(dimsCm.heightCm.toFixed(2)),
        depth_cm: Number(dimsCm.depthCm.toFixed(2)),
      });
    }
  }

  totalWeightKg = Number(Math.max(0.1, totalWeightKg).toFixed(3));
  totalCubicWeightKg = Number(Math.max(0, totalCubicWeightKg).toFixed(3));
  const billableWeightKg = Number(Math.max(totalWeightKg, totalCubicWeightKg).toFixed(3));
  const defaultIsSpecialized = isHeavyFurnitureDimensions(totalWeightKg, totalCubicWeightKg, maxDimCm);

  // Camada 1: Provedor externo configurado (explícito ou auto-descoberto via /v1/manifest)
  const providerUrlRaw = resolveShippingProviderUrl(settings, remoteManifest);
  if (providerUrlRaw) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      const apiKey = settings.SHIPPING_PROVIDER_API_KEY || settings.ENCRIPTA_CATALOG_API_KEY;
      if (apiKey) {
        headers['X-API-Key'] = apiKey;
      }
      if (settings.ENCRIPTA_SITE_ID) {
        headers['X-Encripta-Site-Id'] = settings.ENCRIPTA_SITE_ID;
      }

      const providerRes = await fetch(providerUrlRaw, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          origin_zip: originZip,
          destination_zip: destinationZip,
          weight_kg: totalWeightKg,
          cubic_weight_kg: totalCubicWeightKg,
          billable_weight_kg: billableWeightKg,
          items: resolvedItemsPayload,
        }),
        signal: controller.signal,
      });

      if (providerRes.ok) {
        const providerJson = (await providerRes.json()) as unknown;
        const normalized = normalizeProviderQuotes(providerJson, defaultIsSpecialized);
        const deliveryQuotes = normalized
          .filter((q) => q.serviceId !== 'pickup_at_atelier')
          .sort((a, b) => a.price - b.price);
        if (deliveryQuotes.length > 0) {
          return {
            originZip,
            destinationZip,
            totalWeightKg,
            totalCubicWeightKg,
            billableWeightKg,
            quoteType: 'provider',
            quotes: [...deliveryQuotes, buildPickupShippingQuote()],
          };
        }
      } else {
        console.warn(`[ShippingQuote] Provedor externo retornou HTTP ${providerRes.status}. Usando fallback local.`);
      }
    } catch (err) {
      console.warn('[ShippingQuote] Falha ao consultar provedor externo de frete. Usando fallback local.', err);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Camada 2 (Fallback local server-side calibrado leve vs. pesado) + Camada 3 (Retirada no Ateliê)
  return {
    originZip,
    destinationZip,
    totalWeightKg,
    totalCubicWeightKg,
    billableWeightKg,
    quoteType: 'estimated',
    quotes: [
      buildEstimatedShippingQuote(originZip, destinationZip, billableWeightKg, maxDimCm),
      buildPickupShippingQuote(),
    ],
  };
}

interface IncomingShippingQuoteBody {
  cep?: string;
  zipCode?: string;
  weightKg?: number;
  dimensions?: EncriptaDimensions | null;
  items?: Array<{
    productId?: string;
    variantId?: string | null;
    quantity?: number;
    weightKg?: number | null;
    dimensions?: EncriptaDimensions | null;
  }>;
}

export async function handleShippingQuote(request: Request, env: PagesEnv): Promise<Response> {
  let body: IncomingShippingQuoteBody;
  try {
    body = (await request.json()) as IncomingShippingQuoteBody;
  } catch {
    return jsonResponse({ ok: false, error: 'Corpo JSON inválido.' }, 400);
  }

  const rawCep = String(body?.cep ?? body?.zipCode ?? '').replace(/\D/g, '');
  if (rawCep.length !== 8) {
    return jsonResponse({ ok: false, error: 'CEP inválido. Deve conter 8 dígitos.' }, 400);
  }

  const sanitizedItems: ShippingQuoteItemInput[] = [];
  if (body.items !== undefined) {
    if (!Array.isArray(body.items) || body.items.length > 50) {
      return jsonResponse({ ok: false, error: 'Lista de itens inválida.' }, 400);
    }
    for (const item of body.items) {
      if (!item?.productId || typeof item.productId !== 'string') {
        return jsonResponse({ ok: false, error: 'Identificador de produto inválido.' }, 400);
      }
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
        return jsonResponse({ ok: false, error: 'Quantidade de item inválida.' }, 400);
      }
      sanitizedItems.push({
        productId: item.productId.trim(),
        variantId: item.variantId ?? null,
        quantity: qty,
        weightKg: typeof item.weightKg === 'number' ? item.weightKg : null,
        dimensions: item.dimensions ?? null,
      });
    }
  }

  const settings = await getAllSettings(env.DB, env);
  const result = await quoteShippingServerSide(env.DB, settings, {
    cep: rawCep,
    items: sanitizedItems,
    weightKg: typeof body.weightKg === 'number' ? body.weightKg : null,
    dimensions: body.dimensions ?? null,
  });

  const responsePayload: ShippingQuoteResponse = {
    ok: true,
    originZip: result.originZip,
    destinationZip: result.destinationZip,
    billableWeightKg: result.billableWeightKg,
    quoteType: result.quoteType,
    quotes: result.quotes,
  };

  return jsonResponse(responsePayload, 200);
}

export const onRequestPost: PagesFunction<PagesEnv> = async ({ request, env }) => {
  return handleShippingQuote(request, env);
};

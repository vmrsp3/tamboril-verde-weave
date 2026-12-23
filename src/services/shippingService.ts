import { CartItem, ShippingQuote } from '@/types/cart';
import { EncriptaDimensions, ShippingQuoteResponse } from '@/types/encripta';
import {
  buildEstimatedShippingQuote,
  buildPickupShippingQuote,
  computeCubedWeightKg,
  normalizeDimensionsCm,
  normalizeWeightKg,
} from '@/lib/shippingDimensions';

export interface CalculateShippingOptions {
  originZip?: string;
  items?: CartItem[];
  dimensions?: EncriptaDimensions | null;
}

function calculateShippingLocal(
  cleanZip: string,
  totalWeightKg: number,
  options?: CalculateShippingOptions,
): ShippingQuote[] {
  const originZipClean = (options?.originZip || '76200000').replace(/\D/g, '') || '76200000';

  let resolvedWeightKg = 0;
  let totalCubicKg = 0;
  let maxDimCm = 0;

  if (options?.items && options.items.length > 0) {
    for (const item of options.items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
      const dims = item.dimensions || item.product.canonicalDimensions;
      const unitWeightKg = normalizeWeightKg(dims, item.product.weightKg || 1);
      const dimsCm = normalizeDimensionsCm(dims);
      let unitCubed = computeCubedWeightKg(dims);
      let itemMaxDim = dimsCm.maxDimCm;

      if (unitCubed <= 0) {
        const pLen = Number(item.product.dimensions?.length || 0);
        const pWid = Number(item.product.dimensions?.width || 0);
        const pHei = Number(item.product.dimensions?.height || 0);
        if (pLen > 0 && pWid > 0 && pHei > 0) {
          unitCubed = (pLen * pWid * pHei) / 6000;
        }
        itemMaxDim = Math.max(itemMaxDim, pLen, pWid, pHei);
      }

      resolvedWeightKg += unitWeightKg * qty;
      totalCubicKg += Math.max(0, unitCubed) * qty;
      maxDimCm = Math.max(maxDimCm, itemMaxDim);
    }
  } else if (options?.dimensions) {
    resolvedWeightKg = normalizeWeightKg(options.dimensions, totalWeightKg || 1);
    totalCubicKg = computeCubedWeightKg(options.dimensions);
    maxDimCm = normalizeDimensionsCm(options.dimensions).maxDimCm;
  } else {
    resolvedWeightKg = Number.isFinite(totalWeightKg) && totalWeightKg > 0 ? totalWeightKg : 1;
  }

  const safeWeightKg = Math.max(0.1, resolvedWeightKg || 1);
  const billableWeightKg = Math.max(safeWeightKg, totalCubicKg);

  return [
    buildEstimatedShippingQuote(originZipClean, cleanZip, billableWeightKg, maxDimCm),
    buildPickupShippingQuote(),
  ];
}

class ShippingService {
  /**
   * Consulta cotação server-side (POST /api/shipping/quote) com fallback local transparente e normalizado.
   */
  async calculateShipping(
    zipCode: string,
    totalWeightKg: number,
    options?: CalculateShippingOptions,
  ): Promise<ShippingQuote[]> {
    const cleanZip = zipCode.replace(/\D/g, '');
    if (cleanZip.length !== 8) {
      throw new Error('CEP inválido. Deve conter 8 dígitos.');
    }

    try {
      const payloadItems =
        options?.items && options.items.length > 0
          ? options.items.map((item) => {
              const dims = item.dimensions || item.product.canonicalDimensions || null;
              return {
                productId: item.product.id,
                variantId: item.variantId ?? null,
                quantity: item.quantity,
                weightKg: normalizeWeightKg(dims, item.product.weightKg || 1) || 1,
                dimensions: dims,
              };
            })
          : undefined;

      const normalizedFallbackWeight = payloadItems
        ? payloadItems.reduce((sum, item) => sum + item.weightKg * item.quantity, 0)
        : normalizeWeightKg(options?.dimensions, totalWeightKg || 1);

      const response = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          cep: cleanZip,
          weightKg: Math.max(0.1, normalizedFallbackWeight || 1),
          dimensions: options?.dimensions ?? null,
          ...(payloadItems ? { items: payloadItems } : {}),
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as ShippingQuoteResponse;
        if (data?.ok && Array.isArray(data.quotes) && data.quotes.length > 0) {
          return data.quotes;
        }
      }
    } catch {
      // Fallback transparente para cálculo local normalizado caso BFF não esteja acessível
    }

    return calculateShippingLocal(cleanZip, totalWeightKg, options);
  }
}

export const shippingService = new ShippingService();

export const calculateShipping = (
  zipCode: string,
  totalWeightKg: number,
  options?: CalculateShippingOptions,
) => shippingService.calculateShipping(zipCode, totalWeightKg, options);

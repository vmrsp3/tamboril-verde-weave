import { CartItem, ShippingQuote } from '@/types/cart';
import { EncriptaDimensions } from '@/types/encripta';

export interface CalculateShippingOptions {
  originZip?: string;
  items?: CartItem[];
  dimensions?: EncriptaDimensions | null;
}

function computeCubedWeightKg(dims?: EncriptaDimensions | null): number {
  if (!dims) return 0;
  const w = Number(dims.width ?? 0);
  const h = Number(dims.height ?? 0);
  const d = Number(dims.depth ?? 0);
  if (w <= 0 || h <= 0 || d <= 0) return 0;
  const factor = dims.dimension_unit?.toUpperCase() === 'M' ? 1_000_000 : 1;
  return ((w * h * d) * factor) / 6000;
}

class ShippingService {
  /**
   * Calcula cotação de frete especializado considerando peso real, cubagem e CEP de origem.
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

    const originZipClean = (options?.originZip || '76200000').replace(/\D/g, '');
    const originPrefix = originZipClean.substring(0, 1) || '7';
    const destPrefix = cleanZip.substring(0, 1);

    let totalCubicKg = 0;
    if (options?.items && options.items.length > 0) {
      totalCubicKg = options.items.reduce((sum, item) => {
        const dims = item.dimensions || item.product.canonicalDimensions;
        const unitCubed = computeCubedWeightKg(dims);
        const unitFallback =
          unitCubed > 0
            ? unitCubed
            : (item.product.dimensions.length *
                item.product.dimensions.width *
                item.product.dimensions.height) /
              6000;
        return sum + Math.max(0, unitFallback) * item.quantity;
      }, 0);
    } else if (options?.dimensions) {
      totalCubicKg = computeCubedWeightKg(options.dimensions);
    }

    const billableWeightKg = Math.max(totalWeightKg, totalCubicKg);

    let baseRate = 280;
    let carrierName = 'Expresso Centro-Oeste Cargas Especiais';
    let daysMin = 4;
    let daysMax = 8;

    switch (destPrefix) {
      case '7':
        baseRate = 220;
        carrierName = 'Transportadora Regional Cerrado Express';
        daysMin = 3;
        daysMax = 7;
        break;
      case '0':
      case '1':
        baseRate = 390;
        carrierName = 'Jamef / Rodonaves Especializada';
        daysMin = 5;
        daysMax = 10;
        break;
      case '2':
      case '3':
        baseRate = 360;
        carrierName = 'Transportadora Sudeste Cargas';
        daysMin = 6;
        daysMax = 11;
        break;
      case '8':
      case '9':
        baseRate = 450;
        carrierName = 'Sul Cargas Mobiliário';
        daysMin = 7;
        daysMax = 14;
        break;
      case '4':
      case '5':
        baseRate = 490;
        carrierName = 'Nordeste Linhas Especiais';
        daysMin = 8;
        daysMax = 16;
        break;
      default:
        baseRate = 580;
        carrierName = 'Transportadora de Cargas Especiais do Brasil';
        daysMin = 10;
        daysMax = 20;
        break;
    }

    // Ajuste se o CEP de origem configurado pertencer à mesma macrorregião de destino
    if (originPrefix === destPrefix && destPrefix !== '7') {
      baseRate = Math.max(190, baseRate - 80);
      daysMin = Math.max(2, daysMin - 2);
      daysMax = Math.max(5, daysMax - 3);
    }

    const weightSurcharge = Math.max(0, (billableWeightKg - 20) * 4.5);
    const finalPrice = Math.round(baseRate + weightSurcharge);

    return [
      {
        serviceId: 'carrier_specialized',
        serviceName: 'Transportadora Especializada (Seguro Total & Embalagem Caixa de Madeira)',
        price: finalPrice,
        estimatedDaysMin: daysMin,
        estimatedDaysMax: daysMax,
        carrierName,
        isSpecializedFurniture: true,
      },
      {
        serviceId: 'pickup_at_atelier',
        serviceName: 'Retirada Direta no Ateliê TamborilArt',
        price: 0,
        estimatedDaysMin: 1,
        estimatedDaysMax: 3,
        carrierName: 'Ateliê TamborilArt — Iporá, GO',
        isSpecializedFurniture: false,
      },
    ];
  }
}

export const shippingService = new ShippingService();

export const calculateShipping = (
  zipCode: string,
  totalWeightKg: number,
  options?: CalculateShippingOptions,
) => shippingService.calculateShipping(zipCode, totalWeightKg, options);

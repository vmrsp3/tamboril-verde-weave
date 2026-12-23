// Módulo puro (sem dependências de DOM ou Node) compartilhado entre src/ e functions/
import type { CanonicalShippingQuote, EncriptaDimensions } from '../types/encripta';

export interface NormalizedDimensionsCm {
  widthCm: number;
  heightCm: number;
  depthCm: number;
  maxDimCm: number;
}

const GRAM_UNITS = new Set(['G', 'GR', 'GRAM', 'GRAMS', 'GRAMA', 'GRAMAS']);
const METER_UNITS = new Set(['M', 'MT', 'METRO', 'METROS']);

function toPositiveFinite(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

/**
 * Converte peso para quilogramas (KG), priorizando weight_kg (Opção A do Encripta).
 */
export function normalizeWeightKg(
  dims?: EncriptaDimensions | null,
  fallbackWeightKg = 0,
): number {
  if (dims?.weight_kg !== undefined && dims?.weight_kg !== null) {
    const direct = toPositiveFinite(dims.weight_kg);
    if (direct > 0) return direct;
  }

  if (dims?.weight !== undefined && dims?.weight !== null) {
    const raw = toPositiveFinite(dims.weight);
    if (raw > 0) {
      const unit = (dims.weight_unit || 'KG').trim().toUpperCase();
      if (GRAM_UNITS.has(unit)) return raw / 1000;
      if (unit === 'MG') return raw / 1_000_000;
      return raw;
    }
  }

  return toPositiveFinite(fallbackWeightKg);
}

/**
 * Converte dimensões para centímetros (CM), priorizando *_cm (Opção A do Encripta).
 */
export function normalizeDimensionsCm(dims?: EncriptaDimensions | null): NormalizedDimensionsCm {
  if (!dims) {
    return { widthCm: 0, heightCm: 0, depthCm: 0, maxDimCm: 0 };
  }

  const unit = (dims.dimension_unit || 'CM').trim().toUpperCase();
  const factor = METER_UNITS.has(unit) ? 100 : unit === 'MM' ? 0.1 : 1;

  const resolveAxis = (directCm: number | null | undefined, rawVal: number | null | undefined): number => {
    const direct = directCm !== undefined && directCm !== null ? toPositiveFinite(directCm) : 0;
    if (direct > 0) return direct;
    const raw = rawVal !== undefined && rawVal !== null ? toPositiveFinite(rawVal) : 0;
    return raw > 0 ? raw * factor : 0;
  };

  const widthCm = resolveAxis(dims.width_cm, dims.width);
  const heightCm = resolveAxis(dims.height_cm, dims.height);
  const depthCm = resolveAxis(dims.depth_cm, dims.depth);
  const maxDimCm = Math.max(widthCm, heightCm, depthCm);

  return { widthCm, heightCm, depthCm, maxDimCm };
}

/**
 * Calcula peso cubado em KG: (largura_cm * altura_cm * profundidade_cm) / 6000.
 */
export function computeCubedWeightKg(dims?: EncriptaDimensions | null): number {
  const { widthCm, heightCm, depthCm } = normalizeDimensionsCm(dims);
  if (widthCm <= 0 || heightCm <= 0 || depthCm <= 0) return 0;
  return (widthCm * heightCm * depthCm) / 6000;
}

/**
 * Regra bilateral TamborilArt <-> Encripta:
 * Mobiliário pesado exige transportadora especializada quando peso tarifável >= 30 kg ou maior dimensão >= 100 cm.
 */
export function isHeavyFurnitureDimensions(
  totalWeightKg: number,
  totalCubicWeightKg: number,
  maxDimCm: number,
): boolean {
  return Math.max(totalWeightKg, totalCubicWeightKg) >= 30 || maxDimCm >= 100;
}

/**
 * Formata peso fiel à unidade original (ex.: "300 g", "900 g", "1,8 kg") sem misturar valor em KG com rótulo "g".
 */
export function formatWeightDisplay(
  dims?: EncriptaDimensions | null,
  fallbackWeightKg?: number,
  locale = 'pt-BR',
): string {
  if (dims?.weight !== undefined && dims?.weight !== null) {
    const raw = toPositiveFinite(dims.weight);
    if (raw > 0) {
      const unitUpper = (dims.weight_unit || 'KG').trim().toUpperCase();
      const unitLabel = GRAM_UNITS.has(unitUpper) ? 'g' : unitUpper === 'MG' ? 'mg' : 'kg';
      const formatted = raw.toLocaleString(locale, {
        maximumFractionDigits: unitLabel === 'kg' ? 2 : 1,
      });
      return `${formatted} ${unitLabel}`;
    }
  }

  const normalizedKg = normalizeWeightKg(dims, fallbackWeightKg || 0);
  if (normalizedKg > 0) {
    const formatted = normalizedKg.toLocaleString(locale, { maximumFractionDigits: 2 });
    return `${formatted} kg`;
  }

  return '';
}

export function buildPickupShippingQuote(): CanonicalShippingQuote {
  return {
    serviceId: 'pickup_at_atelier',
    serviceName: 'Retirada Direta no Ateliê TamborilArt',
    price: 0,
    estimatedDaysMin: 1,
    estimatedDaysMax: 3,
    carrierName: 'Ateliê TamborilArt — Iporá, GO',
    isSpecializedFurniture: false,
    quoteType: 'pickup',
  };
}

export function buildEstimatedShippingQuote(
  originZip: string,
  destinationZip: string,
  billableWeightKg: number,
  maxDimCm = 0,
): CanonicalShippingQuote {
  const originPrefix = originZip.substring(0, 1) || '7';
  const destPrefix = destinationZip.substring(0, 1);
  const isHeavy = isHeavyFurnitureDimensions(billableWeightKg, billableWeightKg, maxDimCm);

  if (isHeavy) {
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

    if (originPrefix === destPrefix && destPrefix !== '7') {
      baseRate = Math.max(190, baseRate - 80);
      daysMin = Math.max(2, daysMin - 2);
      daysMax = Math.max(5, daysMax - 3);
    }

    const weightSurcharge = Math.max(0, (billableWeightKg - 20) * 4.5);
    const price = Math.round(baseRate + weightSurcharge);

    return {
      serviceId: 'carrier_specialized',
      serviceName: 'Transportadora Especializada (Seguro Total & Embalagem Caixa de Madeira)',
      price,
      estimatedDaysMin: daysMin,
      estimatedDaysMax: daysMax,
      carrierName,
      isSpecializedFurniture: true,
      quoteType: 'estimated',
    };
  }

  let baseRate = 44;
  let carrierName = 'Envio Rodoviário / Expresso';
  let daysMin = 5;
  let daysMax = 9;

  switch (destPrefix) {
    case '7':
      baseRate = 28;
      carrierName = 'Envio Regional Centro-Oeste';
      daysMin = 2;
      daysMax = 5;
      break;
    case '0':
    case '1':
      baseRate = 42;
      carrierName = 'Envio Rodoviário / Expresso';
      daysMin = 4;
      daysMax = 8;
      break;
    case '2':
    case '3':
      baseRate = 44;
      carrierName = 'Envio Rodoviário / Expresso';
      daysMin = 5;
      daysMax = 9;
      break;
    case '8':
    case '9':
      baseRate = 52;
      carrierName = 'Envio Rodoviário / Expresso';
      daysMin = 6;
      daysMax = 10;
      break;
    case '4':
    case '5':
      baseRate = 58;
      carrierName = 'Envio Nacional Expresso';
      daysMin = 7;
      daysMax = 12;
      break;
    default:
      baseRate = 68;
      carrierName = 'Envio Nacional Expresso';
      daysMin = 8;
      daysMax = 15;
      break;
  }

  if (originPrefix === destPrefix && destPrefix !== '7') {
    baseRate = Math.max(22, baseRate - 12);
    daysMin = Math.max(2, daysMin - 2);
    daysMax = Math.max(4, daysMax - 3);
  }

  const weightSurcharge = Math.max(0, (billableWeightKg - 2) * 3.5);
  const price = Number((baseRate + weightSurcharge).toFixed(2));

  return {
    serviceId: 'carrier_standard',
    serviceName: 'Entrega Padrão Embalada (Estimativa)',
    price,
    estimatedDaysMin: daysMin,
    estimatedDaysMax: daysMax,
    carrierName,
    isSpecializedFurniture: false,
    quoteType: 'estimated',
  };
}

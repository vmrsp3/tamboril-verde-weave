import { ShippingQuote } from '@/types/cart';

class ShippingService {
  /**
   * Calcula cotação de frete especializado para peças pesadas de madeira maciça
   */
  async calculateShipping(zipCode: string, totalWeightKg: number): Promise<ShippingQuote[]> {
    const cleanZip = zipCode.replace(/\D/g, '');
    if (cleanZip.length !== 8) {
      throw new Error('CEP inválido. Deve conter 8 dígitos.');
    }

    // Identificação de macrorregião a partir do primeiro dígito do CEP
    const regionPrefix = cleanZip.substring(0, 1);
    
    // Tabela determinística baseada na distância do Ateliê (Goiás - CEP 76200-000)
    let baseRate = 280; // Tarifa base para centro-oeste
    let carrierName = 'Expresso Centro-Oeste Cargas Especiais';
    let daysMin = 4;
    let daysMax = 8;

    switch (regionPrefix) {
      case '7': // Centro-Oeste (GO, DF, TO, MT, MS)
        baseRate = 220;
        carrierName = 'Transportadora Regional Cerrado Express';
        daysMin = 3;
        daysMax = 7;
        break;
      case '0':
      case '1': // SP Capital e Interior
        baseRate = 390;
        carrierName = 'Jamef / Rodonaves Especializada';
        daysMin = 5;
        daysMax = 10;
        break;
      case '2': // RJ / ES
      case '3': // MG
        baseRate = 360;
        carrierName = 'Braspress Mobiliário Premium';
        daysMin = 6;
        daysMax = 11;
        break;
      case '8':
      case '9': // Sul (PR, SC, RS)
        baseRate = 450;
        carrierName = 'Sul Cargas Mobiliário';
        daysMin = 7;
        daysMax = 14;
        break;
      case '4':
      case '5': // Nordeste
        baseRate = 490;
        carrierName = 'Nordeste Linhas Especiais';
        daysMin = 8;
        daysMax = 16;
        break;
      default: // Norte e outras
        baseRate = 580;
        carrierName = 'Transportadora de Cargas Especiais do Brasil';
        daysMin = 10;
        daysMax = 20;
        break;
    }

    // Adicional por peso (acima de 20kg adiciona taxa por kg de madeira maciça)
    const weightSurcharge = Math.max(0, (totalWeightKg - 20) * 4.5);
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

export const calculateShipping = (zipCode: string, totalWeightKg: number) =>
  shippingService.calculateShipping(zipCode, totalWeightKg);

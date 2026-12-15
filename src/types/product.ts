export type ProductCategory = 
  | 'decoracoes-madeira-pequeno'
  | 'decoracoes-madeira-medio'
  | 'decoracoes-industriais-pequeno'
  | 'decoracoes-industriais-medio'
  | 'suporte-vasos'
  | 'aparadores-criados'
  | 'porta-chaves-objetos'
  | 'araras-gancheiros'
  | 'sapateiras'
  | 'bancos-poltronas'
  | 'mesinhas-centro'
  | 'acessorios-carteiras';

export type ProductAvailability = 'in_stock' | 'made_to_order' | 'sold';

export interface ProductDimensions {
  length: number;        // Comprimento em cm
  width: number;         // Largura em cm
  height: number;        // Altura em cm
  topThickness?: number; // Espessura do tampo em cm (quando aplicável)
}

export interface InstallmentPlan {
  installments: number;  // Quantidade de parcelas (ex: 10x ou 12x)
  amount: number;        // Valor de cada parcela
  withoutInterest: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  pixDiscountPercent?: number; // Desconto à vista no PIX (ex: 5% ou 10%)
  installmentPrice?: InstallmentPlan;
  
  // Atributos de Alta Marcenaria & Autenticidade
  woodType: string;           // Espécie botânica da madeira (ex.: Tamboril, Vinhático, Ipê, Pequi, Aroeira)
  woodOrigin: string;         // Procedência ecológica (ex.: "Raiz resgatada em Iporá-GO")
  finish: string;             // Acabamento (ex.: "Óleo mineral puro atóxico e cera de abelha silvestre")
  dimensions: ProductDimensions;
  weightKg: number;           // Peso estimado para cálculo de frete especializado
  
  // Exclusividade e Propósito
  isUnique: boolean;          // Verdadeiro para peças únicas numeradas (quantidade máx. = 1)
  serialNumber?: string;      // Registro de autenticidade (ex.: "TAM-2026-001")
  hasCertificate: boolean;    // Acompanha certificado físico assinado pelo artesão
  
  // Disponibilidade e Mídia
  availability: ProductAvailability;
  leadTimeDays?: number;      // Prazo de produção em dias úteis (para peças sob encomenda)
  images: string[];           // Galeria de fotografias em alta resolução
  featuredImage: string;
  
  // Narrativa & Especificações
  description: string;
  storytelling: string;       // História da peça e da madeira resgatada
  careInstructions?: string[];
  isFeatured?: boolean;       // Peça em destaque na Home
}

export interface ProductFilter {
  category?: ProductCategory | 'todas';
  woodType?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: ProductAvailability;
  isUnique?: boolean;
  search?: string;
  sortBy?: 'price_asc' | 'price_desc' | 'featured' | 'newest';
}

import {
  CatalogSortOption,
  EncriptaAttribute,
  EncriptaCategoryRef,
  EncriptaDimensions,
  EncriptaProductMedia,
  EncriptaProductOption,
  EncriptaProductVariant,
} from './encripta';

export type LegacyProductCategory =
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

// Aceita categorias dinâmicas vindas do Encripta além das 12 linhas iniciais
export type ProductCategory = string;

export type ProductAvailability = 'in_stock' | 'made_to_order' | 'sold';

export interface ProductDimensions {
  length: number;        // Comprimento/profundidade em cm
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
  pixDiscountPercent?: number;
  installmentPrice?: InstallmentPlan;

  // Campos canônicos Encripta (Seção 3)
  gtin?: string | null;
  type?: 'product' | 'service' | string;
  brand?: string | null;
  status?: string;
  displayOrder?: number;
  searchKeywords?: string[];
  updatedAt?: string;
  compareAtPrice?: number | null;
  currency?: string;
  inStock?: boolean;
  stockQty?: number | null;
  categoryObj?: EncriptaCategoryRef | null;
  subcategoryObj?: EncriptaCategoryRef | null;
  attributes?: EncriptaAttribute[];
  canonicalDimensions?: EncriptaDimensions;
  media?: EncriptaProductMedia;
  hasRealImage?: boolean;
  source?: 'encripta' | 'local';

  // Grade & Variações — Bloco A (Seção 4.1)
  hasVariants?: boolean;
  options?: EncriptaProductOption[];
  variants?: EncriptaProductVariant[];

  // Atributos de Alta Marcenaria & Autenticidade
  woodType: string;
  woodOrigin: string;
  finish: string;
  dimensions: ProductDimensions;
  weightKg: number;

  // Exclusividade e Propósito
  isUnique: boolean;
  serialNumber?: string;
  hasCertificate: boolean;

  // Disponibilidade e Mídia
  availability: ProductAvailability;
  leadTimeDays?: number;
  images: string[];
  featuredImage: string;

  // Narrativa & Especificações
  description: string;
  storytelling: string;
  careInstructions?: string[];
  isFeatured?: boolean;
}

export interface ProductFilter {
  category?: ProductCategory | 'todas';
  subcategory?: string | 'todas';
  woodType?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: ProductAvailability;
  inStock?: boolean;
  isUnique?: boolean;
  search?: string;
  updatedSince?: string;
  page?: number;
  limit?: number;
  sortBy?: CatalogSortOption | 'newest';
}

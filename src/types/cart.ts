import { Product } from '@/types/product';
import { CouponRefusalReason, EncriptaDimensions } from '@/types/encripta';

export interface CartItem {
  itemKey: string; // "${product.id}::${variantId || 'default'}"
  product: Product;
  variantId?: string | null;
  variantTitle?: string | null;
  sku?: string | null;
  imageUrl?: string;
  maxStock?: number | null;
  dimensions?: EncriptaDimensions;
  quantity: number; // Sempre 1 se product.isUnique === true
  priceSnapshot: number; // Preço no momento da adição ao carrinho
}

export interface AppliedCoupon {
  code: string;
  valid: boolean;
  reason?: CouponRefusalReason | null;
  promotion_id: string | null;
  kind: 'coupon' | 'promo_code' | 'referral' | string | null;
  discount_type: 'percent' | 'fixed' | null;
  discount_value: number;
  discount_amount: number;
  min_order_value: number | null;
  expires_at: string | null;
}

export interface ShippingQuote {
  serviceId: string;
  serviceName: string;
  price: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  carrierName: string;
  isSpecializedFurniture: boolean; // Indica transporte rodoviário especializado para móveis nobres
  quoteType?: 'provider' | 'estimated' | 'pickup';
}

export interface CartTotals {
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  totalPix: number;
  itemCount: number;
}

export interface Cart {
  items: CartItem[];
  shippingQuote?: ShippingQuote;
  appliedCoupon?: AppliedCoupon | null;
  subtotal: number;
  total: number;
}

import { AppliedCoupon, CartItem, ShippingQuote } from './cart';

export type PaymentMethod = 'pix' | 'credit_card' | 'concierge_whatsapp';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'in_production'
  | 'quality_check'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface CustomerAddress {
  zipCode: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface CustomerInfo {
  fullName: string;
  document: string; // CPF ou CNPJ
  email: string;
  phone: string;    // WhatsApp de contato
  address: CustomerAddress;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string; // Ex.: "PED-2026-0042"
  createdAt: string;
  status: OrderStatus;
  currency?: string;
  customer: CustomerInfo;
  items: CartItem[];
  shipping: ShippingQuote;
  paymentMethod: PaymentMethod;
  installments?: number;
  couponCode?: string | null;
  couponDiscount?: number;
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  pixDiscountApplied?: boolean;

  // Metadados para o Sistema Encripta
  encriptaSyncStatus?: 'synced' | 'pending' | 'mock_local';
  encriptaOrderId?: string | null;
}

export interface CreateOrderDTO {
  customer: CustomerInfo;
  items: CartItem[];
  shipping: ShippingQuote;
  paymentMethod: PaymentMethod;
  installments?: number;
  coupon?: AppliedCoupon | null;
  notes?: string;
  currency?: string;
}

export type CreateOrderInput = CreateOrderDTO;

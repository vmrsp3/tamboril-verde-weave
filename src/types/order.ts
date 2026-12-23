import { AppliedCoupon, CartItem, ShippingQuote } from './cart';

export type PaymentMethod = 'pix' | 'credit_card' | 'concierge_whatsapp';

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'confirmed'
  | 'in_production'
  | 'quality_check'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type OrderPaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'refunded'
  | 'awaiting_gateway_config';

export interface OrderPaymentDetails {
  id: string;
  provider: string;
  externalId: string | null;
  method: 'pix' | 'credit_card';
  status: OrderPaymentStatus;
  amount: number;
  pixPayload: string | null;
  qrCodeImage: string | null;
  paymentUrl: string | null;
  expiresAt: string | null;
  mode?: 'gateway' | 'assisted_fallback';
}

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

  // Metadados de pagamento e sincronização com o Sistema Encripta
  orderAccessToken?: string;
  paymentStatus?: OrderPaymentStatus;
  paymentDetails?: OrderPaymentDetails | null;
  paidAt?: string | null;
  encriptaSyncStatus?:
    | 'synced'
    | 'pending'
    | 'mock_local'
    | 'awaiting_payment'
    | 'retry_pending'
    | 'local_only';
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

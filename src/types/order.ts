import { CartItem, ShippingQuote } from './cart';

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
  orderNumber: string;        // Ex.: "TAM-PED-2026-0042"
  createdAt: string;
  status: OrderStatus;
  customer: CustomerInfo;
  items: CartItem[];
  shipping: ShippingQuote;
  paymentMethod: PaymentMethod;
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  pixDiscountApplied?: boolean;
  
  // Metadados para o Sistema Encripta
  encriptaSyncStatus?: 'synced' | 'pending' | 'mock_local';
  encriptaOrderId?: string;
}

export interface CreateOrderDTO {
  customer: CustomerInfo;
  items: CartItem[];
  shipping: ShippingQuote;
  paymentMethod: PaymentMethod;
}

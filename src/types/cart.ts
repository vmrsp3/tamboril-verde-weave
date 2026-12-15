import { Product } from './product';

export interface CartItem {
  product: Product;
  quantity: number; // Sempre 1 se product.isUnique === true
  priceSnapshot: number; // Preço no momento da adição ao carrinho
}

export interface ShippingQuote {
  serviceId: string;
  serviceName: string;
  price: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  carrierName: string;
  isSpecializedFurniture: boolean; // Indica transporte rodoviário especializado para móveis nobres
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
  subtotal: number;
  total: number;
}

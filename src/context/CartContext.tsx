import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { Product } from '@/types/product';
import { AppliedCoupon, CartItem, ShippingQuote, Cart } from '@/types/cart';
import { CouponValidateRequest, CouponValidateResponse, EncriptaProductVariant } from '@/types/encripta';
import { formatCouponRefusalMessage } from '@/lib/productAdapter';

export interface CouponValidationFeedback {
  ok: boolean;
  message: string;
  coupon?: AppliedCoupon;
}

interface CartContextType {
  items: CartItem[];
  shippingQuote: ShippingQuote | null;
  appliedCoupon: AppliedCoupon | null;
  couponDiscount: number;
  subtotal: number;
  shippingPrice: number;
  total: number;
  totalPix: number;
  itemCount: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (product: Product, quantity?: number, variant?: EncriptaProductVariant | null) => boolean;
  removeItem: (itemKey: string) => void;
  updateQuantity: (itemKey: string, quantity: number) => void;
  setShippingQuote: (quote: ShippingQuote | null) => void;
  applyCoupon: (code: string, customerKey?: string | null) => Promise<CouponValidationFeedback>;
  removeCoupon: () => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = 'tamboril_cart';

function normalizeStoredItems(rawItems: unknown): CartItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .filter((i): i is Partial<CartItem> & { product: Product; quantity: number; priceSnapshot: number } =>
      Boolean(i && typeof i === 'object' && 'product' in i && (i as CartItem).product?.id),
    )
    .map((i) => ({
      ...i,
      itemKey: i.itemKey || `${i.product.id}::${i.variantId || 'default'}`,
      variantId: i.variantId ?? null,
      variantTitle: i.variantTitle ?? null,
      sku: i.sku ?? i.product.sku,
      imageUrl: i.imageUrl || i.product.featuredImage,
      maxStock: i.maxStock ?? i.product.stockQty ?? null,
      dimensions: i.dimensions || i.product.canonicalDimensions,
    }));
}

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: Cart = JSON.parse(raw);
        return normalizeStoredItems(parsed.items);
      }
    } catch (e) {
      console.warn('Falha ao ler carrinho do localStorage', e);
    }
    return [];
  });

  const [shippingQuote, setShippingQuoteState] = useState<ShippingQuote | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: Cart = JSON.parse(raw);
        return parsed.shippingQuote || null;
      }
    } catch {
      // Ignora
    }
    return null;
  });

  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: Cart = JSON.parse(raw);
        return parsed.appliedCoupon || null;
      }
    } catch {
      // Ignora
    }
    return null;
  });

  const [isOpen, setIsOpen] = useState(false);

  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, i) => sum + i.priceSnapshot * i.quantity, 0), [items]);

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || !appliedCoupon.valid || subtotal <= 0) return 0;
    return Math.min(subtotal, Math.max(0, Number(appliedCoupon.discount_amount || 0)));
  }, [appliedCoupon, subtotal]);

  const shippingPrice = useMemo(() => (shippingQuote ? shippingQuote.price : 0), [shippingQuote]);

  const total = useMemo(
    () => Math.max(0, subtotal - couponDiscount) + shippingPrice,
    [subtotal, couponDiscount, shippingPrice],
  );

  const totalPix = useMemo(() => {
    const discountedSubtotal = items.reduce((sum, i) => {
      const pixPct = i.product.pixDiscountPercent || 0;
      const itemNet = i.priceSnapshot * (1 - pixPct / 100);
      return sum + itemNet * i.quantity;
    }, 0);
    return Math.max(0, Math.round(discountedSubtotal - couponDiscount + shippingPrice));
  }, [items, couponDiscount, shippingPrice]);

  useEffect(() => {
    try {
      const cartData: Cart = {
        items,
        shippingQuote: shippingQuote || undefined,
        appliedCoupon,
        subtotal,
        total,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cartData));
      window.dispatchEvent(new CustomEvent('cart-updated'));
    } catch (e) {
      console.error('Erro ao sincronizar carrinho com localStorage', e);
    }
  }, [items, shippingQuote, appliedCoupon, subtotal, total]);

  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev);
    const handleOpen = () => setIsOpen(true);
    const handleClose = () => setIsOpen(false);

    window.addEventListener('toggle-cart', handleToggle);
    window.addEventListener('open-cart', handleOpen);
    window.addEventListener('close-cart', handleClose);

    return () => {
      window.removeEventListener('toggle-cart', handleToggle);
      window.removeEventListener('open-cart', handleOpen);
      window.removeEventListener('close-cart', handleClose);
    };
  }, []);

  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);
  const toggleCart = () => setIsOpen((prev) => !prev);

  const addItem = (
    product: Product,
    quantity = 1,
    variant?: EncriptaProductVariant | null,
  ): boolean => {
    const isInStock = variant ? variant.in_stock : product.inStock !== false && product.availability !== 'sold';
    if (!isInStock) {
      return false;
    }

    const variantId = variant?.variant_id || null;
    const itemKey = `${product.id}::${variantId || 'default'}`;
    const maxStock = product.isUnique
      ? 1
      : variant
        ? variant.stock_qty ?? null
        : product.stockQty ?? null;
    const effectivePrice = variant ? Number(variant.price) : Number(product.price);
    const effectiveSku = variant?.sku || product.sku;
    const effectiveImage = variant?.image_url || product.featuredImage;
    const effectiveDims = variant?.dimensions || product.canonicalDimensions;

    let added = false;
    setItems((prevItems) => {
      const existingIndex = prevItems.findIndex(
        (i) => i.itemKey === itemKey || (!variantId && i.itemKey === product.id),
      );

      if (existingIndex > -1) {
        const existing = prevItems[existingIndex];
        if (product.isUnique) {
          return prevItems;
        }
        const nextQty = existing.quantity + quantity;
        if (typeof maxStock === 'number' && maxStock >= 0 && nextQty > maxStock) {
          return prevItems;
        }
        const updated = [...prevItems];
        updated[existingIndex] = { ...existing, quantity: nextQty };
        added = true;
        return updated;
      }

      const initialQty = product.isUnique
        ? 1
        : typeof maxStock === 'number' && maxStock >= 0
          ? Math.min(quantity, maxStock)
          : quantity;

      if (initialQty <= 0) return prevItems;

      added = true;
      return [
        ...prevItems,
        {
          itemKey,
          product,
          variantId,
          variantTitle: variant?.title || null,
          sku: effectiveSku,
          imageUrl: effectiveImage,
          maxStock,
          dimensions: effectiveDims,
          quantity: initialQty,
          priceSnapshot: effectivePrice,
        },
      ];
    });

    if (added) {
      setIsOpen(true);
    }
    return added;
  };

  const removeItem = (itemKey: string) => {
    setItems((prev) => prev.filter((i) => i.itemKey !== itemKey && i.product.id !== itemKey));
  };

  const updateQuantity = (itemKey: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(itemKey);
      return;
    }

    setItems((prev) =>
      prev.map((i) => {
        if (i.itemKey === itemKey || i.product.id === itemKey) {
          if (i.product.isUnique) {
            return { ...i, quantity: 1 };
          }
          const clamped =
            typeof i.maxStock === 'number' && i.maxStock >= 0 ? Math.min(quantity, i.maxStock) : quantity;
          return { ...i, quantity: Math.max(1, clamped) };
        }
        return i;
      }),
    );
  };

  const setShippingQuote = (quote: ShippingQuote | null) => {
    setShippingQuoteState(quote);
  };

  const applyCoupon = async (
    code: string,
    customerKey?: string | null,
  ): Promise<CouponValidationFeedback> => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      return { ok: false, message: 'Informe um código de cupom.' };
    }

    const payload: CouponValidateRequest = {
      code: cleanCode,
      order_value: subtotal,
      customer_key: customerKey || null,
      items: items.map((item) => ({
        product_id: item.product.id,
        variant_id: item.variantId ?? null,
        category_id: item.product.categoryObj?.id ?? item.product.category,
        quantity: item.quantity,
        unit_price: item.priceSnapshot,
      })),
    };

    try {
      const response = await fetch('/api/checkout/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        return { ok: false, message: 'Não foi possível validar o cupom no momento.' };
      }

      const data = (await response.json()) as CouponValidateResponse;
      if (!data.valid) {
        return { ok: false, message: formatCouponRefusalMessage(data) };
      }

      const couponObj: AppliedCoupon = {
        code: cleanCode,
        ...data,
      };
      setAppliedCoupon(couponObj);
      return {
        ok: true,
        message: `Cupom ${cleanCode} aplicado!`,
        coupon: couponObj,
      };
    } catch {
      return { ok: false, message: 'Serviço de cupons indisponível no momento.' };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
  };

  const clearCart = () => {
    setItems([]);
    setShippingQuoteState(null);
    setAppliedCoupon(null);
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('cart-updated'));
  };

  return (
    <CartContext.Provider
      value={{
        items,
        shippingQuote,
        appliedCoupon,
        couponDiscount,
        subtotal,
        shippingPrice,
        total,
        totalPix,
        itemCount,
        isOpen,
        openCart,
        closeCart,
        toggleCart,
        addItem,
        removeItem,
        updateQuantity,
        setShippingQuote,
        applyCoupon,
        removeCoupon,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export { CartContext };
export type { CartContextType };

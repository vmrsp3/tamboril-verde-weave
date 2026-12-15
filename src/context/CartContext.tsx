import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { Product } from '@/types/product';
import { CartItem, ShippingQuote, Cart } from '@/types/cart';

interface CartContextType {
  items: CartItem[];
  shippingQuote: ShippingQuote | null;
  subtotal: number;
  shippingPrice: number;
  total: number;
  totalPix: number;
  itemCount: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (product: Product, quantity?: number) => boolean;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  setShippingQuote: (quote: ShippingQuote | null) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = 'tamboril_cart';

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: Cart = JSON.parse(raw);
        if (Array.isArray(parsed.items)) return parsed.items;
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
    } catch (e) {
      // Ignora
    }
    return null;
  });

  const [isOpen, setIsOpen] = useState(false);

  // Sincroniza estado para o localStorage
  useEffect(() => {
    try {
      const sub = items.reduce((sum, i) => sum + i.priceSnapshot * i.quantity, 0);
      const ship = shippingQuote ? shippingQuote.price : 0;
      const cartData: Cart = {
        items,
        shippingQuote: shippingQuote || undefined,
        subtotal: sub,
        total: sub + ship,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cartData));
      window.dispatchEvent(new CustomEvent('cart-updated'));
    } catch (e) {
      console.error('Erro ao sincronizar carrinho com localStorage', e);
    }
  }, [items, shippingQuote]);

  // Listener para eventos globais de abertura de carrinho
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

  const addItem = (product: Product, quantity = 1): boolean => {
    let added = false;
    setItems((prevItems) => {
      const existingIndex = prevItems.findIndex((i) => i.product.id === product.id);

      if (existingIndex > -1) {
        if (product.isUnique) {
          // Peça única não permite mais de 1 unidade
          return prevItems;
        }
        const updated = [...prevItems];
        updated[existingIndex].quantity += quantity;
        added = true;
        return updated;
      }

      added = true;
      return [
        ...prevItems,
        {
          product,
          quantity: product.isUnique ? 1 : quantity,
          priceSnapshot: product.price,
        },
      ];
    });

    setIsOpen(true);
    return added;
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }

    setItems((prev) =>
      prev.map((i) => {
        if (i.product.id === productId) {
          if (i.product.isUnique) {
            return { ...i, quantity: 1 };
          }
          return { ...i, quantity };
        }
        return i;
      })
    );
  };

  const setShippingQuote = (quote: ShippingQuote | null) => {
    setShippingQuoteState(quote);
  };

  const clearCart = () => {
    setItems([]);
    setShippingQuoteState(null);
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('cart-updated'));
  };

  const itemCount = useMemo(() => {
    return items.reduce((sum, i) => sum + i.quantity, 0);
  }, [items]);

  const subtotal = useMemo(() => {
    return items.reduce((sum, i) => sum + i.priceSnapshot * i.quantity, 0);
  }, [items]);

  const shippingPrice = useMemo(() => {
    return shippingQuote ? shippingQuote.price : 0;
  }, [shippingQuote]);

  const total = useMemo(() => {
    return subtotal + shippingPrice;
  }, [subtotal, shippingPrice]);

  const totalPix = useMemo(() => {
    const discountedSubtotal = items.reduce((sum, i) => {
      const discount = i.product.pixDiscountPercent || 0;
      const discountedItemPrice = i.priceSnapshot * (1 - discount / 100);
      return sum + discountedItemPrice * i.quantity;
    }, 0);
    return Math.round(discountedSubtotal + shippingPrice);
  }, [items, shippingPrice]);

  return (
    <CartContext.Provider
      value={{
        items,
        shippingQuote,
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
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export { CartContext };
export type { CartContextType };

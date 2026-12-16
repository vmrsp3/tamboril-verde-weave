import { Order, CreateOrderDTO } from '@/types/order';
import { CheckoutOrderResponse } from '@/types/encripta';

const LOCAL_STORAGE_ORDERS_KEY = 'tamboril_art_orders_v1';

class OrderService {
  async createOrder(orderData: CreateOrderDTO): Promise<Order> {
    const orderNumber = `PED-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const subtotal = orderData.items.reduce(
      (acc, item) => acc + item.priceSnapshot * item.quantity,
      0,
    );
    const shippingCost = Number(orderData.shipping.price || 0);
    const couponDiscount = orderData.coupon?.valid
      ? Math.min(subtotal, Math.max(0, Number(orderData.coupon.discount_amount || 0)))
      : 0;

    const netAfterCoupon = Math.max(0, subtotal - couponDiscount);
    const pixDiscount = orderData.paymentMethod === 'pix' ? Math.round(netAfterCoupon * 0.1) : 0;
    const totalDiscount = Number((couponDiscount + pixDiscount).toFixed(2));
    const total = Number(Math.max(0, subtotal - totalDiscount + shippingCost).toFixed(2));

    const newOrder: Order = {
      id: orderNumber,
      orderNumber,
      createdAt: new Date().toISOString(),
      status: 'pending',
      currency: orderData.currency || 'BRL',
      customer: {
        ...orderData.customer,
        notes: orderData.notes || orderData.customer.notes,
      },
      items: orderData.items,
      shipping: orderData.shipping,
      paymentMethod: orderData.paymentMethod,
      installments: orderData.installments || 1,
      couponCode: orderData.coupon?.code || null,
      couponDiscount,
      subtotal,
      shippingCost,
      discount: totalDiscount,
      total,
      pixDiscountApplied: orderData.paymentMethod === 'pix',
      encriptaSyncStatus: 'mock_local',
      encriptaOrderId: null,
    };

    // 1. Persistência imediata local no navegador
    this.saveOrderLocally(newOrder);

    // 2. Despacho seguro via BFF server-side (nunca expõe segredos Encripta no frontend)
    try {
      const response = await fetch('/api/checkout/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          id: newOrder.id,
          orderNumber: newOrder.orderNumber,
          createdAt: newOrder.createdAt,
          status: newOrder.status,
          paymentMethod: newOrder.paymentMethod,
          installments: newOrder.installments,
          notes: newOrder.customer.notes,
          couponCode: newOrder.couponCode,
          couponDiscount: newOrder.couponDiscount,
          subtotal: newOrder.subtotal,
          discount: newOrder.discount,
          shippingCost: newOrder.shippingCost,
          total: newOrder.total,
          customer: newOrder.customer,
          shipping: newOrder.shipping,
          items: newOrder.items.map((item) => ({
            productId: item.product.id,
            sku: item.sku || item.product.sku,
            name: item.product.name,
            variantId: item.variantId ?? null,
            variantTitle: item.variantTitle ?? null,
            quantity: item.quantity,
            unitPrice: item.priceSnapshot,
          })),
        }),
      });

      if (response.ok) {
        const result = (await response.json()) as CheckoutOrderResponse;
        newOrder.encriptaSyncStatus = result.encripta_sync_status;
        newOrder.encriptaOrderId = result.encripta_order_id ?? null;
        this.saveOrderLocally(newOrder);
      }
    } catch (err) {
      console.warn('[OrderService] Pedido salvo localmente, envio ao BFF pendente.', err);
    }

    return newOrder;
  }

  getOrders(): Order[] {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_ORDERS_KEY);
      return data ? (JSON.parse(data) as Order[]) : [];
    } catch {
      return [];
    }
  }

  getOrderById(orderId: string): Order | undefined {
    return this.getOrders().find((o) => o.id === orderId || o.orderNumber === orderId);
  }

  private saveOrderLocally(order: Order): void {
    const existing = this.getOrders().filter((o) => o.id !== order.id);
    existing.unshift(order);
    localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(existing));
  }

  /**
   * Gera texto em claro (sem encodeURIComponent) para WhatsApp Concierge.
   */
  formatWhatsAppOrderMessage(order: Order): string {
    const itemsList = order.items
      .map((item) => {
        const variantLabel = item.variantTitle ? ` — ${item.variantTitle}` : '';
        return `• ${item.quantity}x ${item.product.name}${variantLabel} (${item.product.woodType}) - R$ ${item.priceSnapshot.toLocaleString('pt-BR')}`;
      })
      .join('\n');

    const paymentLabel =
      order.paymentMethod === 'pix'
        ? 'PIX (com 10% de desconto)'
        : order.paymentMethod === 'credit_card'
          ? `Cartão de Crédito Parcelado (${order.installments || 1}x)`
          : 'Acordo com Concierge VIP';

    return `*TAMBORILART — NOVO PEDIDO EXCLUSIVO*
---------------------------------------
*Pedido:* ${order.orderNumber}
*Data:* ${new Date(order.createdAt).toLocaleDateString('pt-BR')}

*CLIENTE:*
Nome: ${order.customer.fullName}
Documento: ${order.customer.document}
WhatsApp: ${order.customer.phone}
Entrega: ${order.customer.address.street}, ${order.customer.address.number} - ${order.customer.address.neighborhood}, ${order.customer.address.city}/${order.customer.address.state} (CEP: ${order.customer.address.zipCode})

*PEÇAS SELECIONADAS:*
${itemsList}

*VALORES:*
Subtotal: R$ ${order.subtotal.toLocaleString('pt-BR')}
Frete Especializado (${order.shipping.carrierName}): R$ ${order.shippingCost.toLocaleString('pt-BR')}
${order.couponCode ? `Cupom (${order.couponCode}): aplicado\n` : ''}${order.discount > 0 ? `Desconto Total: - R$ ${order.discount.toLocaleString('pt-BR')}\n` : ''}*TOTAL FINAL:* R$ ${order.total.toLocaleString('pt-BR')}
*Forma de Pagamento:* ${paymentLabel}

Gostaria de confirmar a reserva e combinar os detalhes de entrega!`;
  }

  generateWhatsAppConciergeMessage(order: Order): string {
    return encodeURIComponent(this.formatWhatsAppOrderMessage(order));
  }
}

export const orderService = new OrderService();

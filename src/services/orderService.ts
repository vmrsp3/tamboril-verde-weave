import { Order, CreateOrderDTO } from '@/types/order';

const ENCRIPTA_API_URL = import.meta.env.VITE_ENCRIPTA_API_URL || '';
const LOCAL_STORAGE_ORDERS_KEY = 'tamboril_art_orders_v1';

class OrderService {
  async createOrder(orderData: CreateOrderDTO): Promise<Order> {
    const orderNumber = `TAM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const subtotal = orderData.items.reduce((acc, item) => acc + item.priceSnapshot * item.quantity, 0);
    const shippingCost = orderData.shipping.price;
    
    // Desconto de 10% no PIX
    let discount = 0;
    if (orderData.paymentMethod === 'pix') {
      discount = Math.round(subtotal * 0.1);
    }

    const total = subtotal + shippingCost - discount;

    const newOrder: Order = {
      id: `order_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      orderNumber,
      createdAt: new Date().toISOString(),
      status: 'pending',
      customer: orderData.customer,
      items: orderData.items,
      shipping: orderData.shipping,
      paymentMethod: orderData.paymentMethod,
      subtotal,
      shippingCost,
      discount,
      total,
      pixDiscountApplied: orderData.paymentMethod === 'pix',
      encriptaSyncStatus: ENCRIPTA_API_URL ? 'pending' : 'mock_local',
    };

    // 1. Persistência local no navegador
    this.saveOrderLocally(newOrder);

    // 2. Integração com a API do Sistema Encripta (quando URL fornecida)
    if (ENCRIPTA_API_URL) {
      try {
        const response = await fetch(`${ENCRIPTA_API_URL}/api/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_ENCRIPTA_API_KEY || ''}`,
          },
          body: JSON.stringify(newOrder),
        });

        if (response.ok) {
          const result = await response.json();
          newOrder.encriptaSyncStatus = 'synced';
          newOrder.encriptaOrderId = result.id;
          this.saveOrderLocally(newOrder);
        }
      } catch (err) {
        console.warn('[OrderService] Pedido salvo localmente, envio para o Sistema Encripta pendente.', err);
      }
    }

    return newOrder;
  }

  getOrders(): Order[] {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_ORDERS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  getOrderById(orderId: string): Order | undefined {
    return this.getOrders().find((o) => o.id === orderId);
  }

  private saveOrderLocally(order: Order): void {
    const existing = this.getOrders().filter((o) => o.id !== order.id);
    existing.unshift(order);
    localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(existing));
  }

  /**
   * Formata mensagem para atendimento VIP no WhatsApp
   */
  generateWhatsAppConciergeMessage(order: Order): string {
    const itemsList = order.items
      .map((item) => `• ${item.quantity}x ${item.product.name} (${item.product.woodType}) - R$ ${item.priceSnapshot.toLocaleString('pt-BR')}`)
      .join('\n');

    const paymentLabel = order.paymentMethod === 'pix' 
      ? 'PIX (com 10% de desconto)' 
      : order.paymentMethod === 'credit_card' 
      ? 'Cartão de Crédito Parcelado' 
      : 'Acordo com Concierge';

    return encodeURIComponent(
`*TAMBORILART — NOVO PEDIDO EXCLUSIVO*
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
${order.discount > 0 ? `Desconto: - R$ ${order.discount.toLocaleString('pt-BR')}\n` : ''}*TOTAL FINAL:* R$ ${order.total.toLocaleString('pt-BR')}
*Forma de Pagamento:* ${paymentLabel}

Gostaria de confirmar a reserva e combinar os detalhes de entrega!`
    );
  }
}

export const orderService = new OrderService();

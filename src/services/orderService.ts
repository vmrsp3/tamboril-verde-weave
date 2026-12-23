import { Order, CreateOrderDTO, OrderPaymentDetails, OrderPaymentStatus, OrderStatus } from '@/types/order';
import {
  CheckoutOrderResponse,
  CheckoutOrderStatusResponse,
  CheckoutPaymentInfo,
  CheckoutPaymentResponse,
} from '@/types/encripta';

const LEGACY_LOCAL_STORAGE_KEY = 'tamboril_art_orders_v1';
const SESSION_ORDER_SUMMARY_KEY = 'tamboril_last_order_summary';

function purgeLegacyPiiStorage(): void {
  try {
    localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
  } catch {
    // Ignora ambientes sem acesso a localStorage
  }
}

function mapPaymentInfoToDetails(
  info: CheckoutPaymentInfo,
  mode?: 'gateway' | 'assisted_fallback',
): OrderPaymentDetails {
  return {
    id: info.id,
    provider: info.provider,
    externalId: info.external_id,
    method: info.method,
    status: info.status as OrderPaymentStatus,
    amount: Number(info.amount),
    pixPayload: info.pix_payload,
    qrCodeImage: info.qr_code_image,
    paymentUrl: info.payment_url,
    expiresAt: info.expires_at,
    mode: mode ?? (info.provider === 'manual_atelier' ? 'assisted_fallback' : 'gateway'),
  };
}

function buildSanitizedOrderSummary(order: Order): Order {
  const firstName = (order.customer.fullName || '').trim().split(/\s+/)[0] || '';
  return {
    ...order,
    customer: {
      fullName: firstName,
      document: '',
      email: '',
      phone: '',
      address: {
        zipCode: '',
        street: '',
        number: '',
        complement: undefined,
        neighborhood: '',
        city: '',
        state: '',
      },
      notes: undefined,
    },
  };
}

class OrderService {
  async createOrder(orderData: CreateOrderDTO): Promise<Order> {
    purgeLegacyPiiStorage();

    const orderNumber = `PED-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const subtotal = orderData.items.reduce(
      (acc, item) => acc + item.priceSnapshot * item.quantity,
      0,
    );
    const shippingCost = Number(orderData.shipping.price || 0);
    const couponDiscount = orderData.coupon?.valid
      ? Math.min(subtotal, Math.max(0, Number(orderData.coupon.discount_amount || 0)))
      : 0;

    const totalDiscount = Number(couponDiscount.toFixed(2));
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
      pixDiscountApplied: false,
      paymentStatus: 'pending',
      paymentDetails: null,
      paidAt: null,
      encriptaSyncStatus: 'mock_local',
      encriptaOrderId: null,
    };

    // Despacho seguro via BFF server-side (recalcula preços/cupom/frete e persiste no D1 como pending)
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
        paymentMethod: newOrder.paymentMethod,
        installments: newOrder.installments,
        notes: newOrder.customer.notes,
        couponCode: newOrder.couponCode,
        shippingCost: newOrder.shippingCost,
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

    if (!response.ok) {
      let errMsg = 'Não foi possível finalizar o pedido. Verifique os itens da sacola.';
      try {
        const errBody = (await response.json()) as { error?: string };
        if (errBody?.error) errMsg = errBody.error;
      } catch {
        // Mantém mensagem genérica segura
      }
      throw new Error(errMsg);
    }

    const result = (await response.json()) as CheckoutOrderResponse;
    newOrder.orderAccessToken = result.access_token;
    newOrder.encriptaSyncStatus = result.encripta_sync_status;
    newOrder.encriptaOrderId = result.encripta_order_id ?? null;
    if (result.summary) {
      newOrder.subtotal = result.summary.subtotal;
      newOrder.discount = result.summary.discount_total;
      newOrder.shippingCost = result.summary.shipping_total;
      newOrder.total = result.summary.total;
      newOrder.currency = result.summary.currency || newOrder.currency;
      newOrder.status = (result.summary.status as OrderStatus) || 'pending';
      newOrder.paymentStatus = (result.summary.payment_status as OrderPaymentStatus) || 'pending';
      if (result.summary.shipping_quote_type) {
        newOrder.shipping = {
          ...newOrder.shipping,
          price: result.summary.shipping_total,
          quoteType: result.summary.shipping_quote_type,
        };
      }
    }

    // Armazena apenas resumo não-sensível em sessionStorage (sem CPF/CNPJ, e-mail, telefone ou endereço)
    this.saveOrderSummaryToSession(newOrder);

    return newOrder;
  }

  async createPayment(
    orderId: string,
    accessToken: string,
    method: 'pix' | 'credit_card',
    installments?: number,
  ): Promise<{ mode: 'gateway' | 'assisted_fallback'; payment: OrderPaymentDetails }> {
    const response = await fetch('/api/checkout/payments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Order-Token': accessToken,
      },
      body: JSON.stringify({
        orderId,
        accessToken,
        method,
        ...(method === 'credit_card' && installments ? { installments } : {}),
      }),
    });

    if (!response.ok) {
      let errMsg = 'Não foi possível iniciar a cobrança para este pedido.';
      try {
        const errBody = (await response.json()) as { error?: string };
        if (errBody?.error) errMsg = errBody.error;
      } catch {
        // Mantém mensagem genérica
      }
      throw new Error(errMsg);
    }

    const data = (await response.json()) as CheckoutPaymentResponse;
    if (!data?.ok || !data.payment) {
      throw new Error(data?.error || 'Resposta inválida ao gerar cobrança.');
    }

    const mode = data.mode || 'assisted_fallback';
    return {
      mode,
      payment: mapPaymentInfoToDetails(data.payment, mode),
    };
  }

  async getOrderStatus(
    orderId: string,
    accessToken: string,
  ): Promise<CheckoutOrderStatusResponse | null> {
    if (!orderId || !accessToken) return null;
    try {
      const qs = new URLSearchParams({ orderId, token: accessToken });
      const response = await fetch(`/api/checkout/orders?${qs.toString()}`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-Order-Token': accessToken,
        },
      });
      if (!response.ok) return null;
      const data = (await response.json()) as CheckoutOrderStatusResponse;
      return data?.ok ? data : null;
    } catch {
      return null;
    }
  }

  updateSessionOrder(order: Order): void {
    this.saveOrderSummaryToSession(order);
  }

  getOrderById(orderId: string): Order | undefined {
    purgeLegacyPiiStorage();
    try {
      const raw = sessionStorage.getItem(SESSION_ORDER_SUMMARY_KEY);
      if (!raw) return undefined;
      const parsed = JSON.parse(raw) as Order;
      if (parsed && (parsed.id === orderId || parsed.orderNumber === orderId)) {
        return parsed;
      }
    } catch {
      // Ignora
    }
    return undefined;
  }

  private saveOrderSummaryToSession(order: Order): void {
    try {
      const sanitized = buildSanitizedOrderSummary(order);
      sessionStorage.setItem(SESSION_ORDER_SUMMARY_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignora ambientes sem sessionStorage
    }
  }

  /**
   * Gera texto em claro (sem encodeURIComponent) para WhatsApp Concierge.
   */
  formatWhatsAppOrderMessage(order: Order): string {
    const itemsList = order.items
      .map((item) => {
        const variantLabel = item.variantTitle ? ` — ${item.variantTitle}` : '';
        const materialLabel = item.product.woodType ? ` (${item.product.woodType})` : '';
        return `• ${item.quantity}x ${item.product.name}${variantLabel}${materialLabel} - R$ ${item.priceSnapshot.toLocaleString('pt-BR')}`;
      })
      .join('\n');

    const paymentLabel =
      order.paymentMethod === 'pix'
        ? 'PIX (a confirmar com o ateliê)'
        : order.paymentMethod === 'credit_card'
          ? `Cartão de Crédito (${order.installments || 1}x via link seguro)`
          : 'Atendimento direto com o ateliê';

    const customerLines: string[] = [];
    if (order.customer.fullName) customerLines.push(`Nome: ${order.customer.fullName}`);
    if (order.customer.document) customerLines.push(`Documento: ${order.customer.document}`);
    if (order.customer.phone) customerLines.push(`WhatsApp: ${order.customer.phone}`);
    if (order.customer.address.street && order.customer.address.city) {
      customerLines.push(
        `Entrega: ${order.customer.address.street}, ${order.customer.address.number} - ${order.customer.address.neighborhood}, ${order.customer.address.city}/${order.customer.address.state} (CEP: ${order.customer.address.zipCode})`,
      );
    }

    const customerSection = customerLines.length > 0 ? `*CLIENTE:*\n${customerLines.join('\n')}\n\n` : '';

    return `*TAMBORIL — NOVO PEDIDO*
---------------------------------------
*Pedido:* ${order.orderNumber}
*Data:* ${new Date(order.createdAt).toLocaleDateString('pt-BR')}

${customerSection}*PEÇAS SELECIONADAS:*
${itemsList}

*VALORES:*
Subtotal: R$ ${order.subtotal.toLocaleString('pt-BR')}
Frete Especializado (${order.shipping.carrierName}): R$ ${order.shippingCost.toLocaleString('pt-BR')}
${order.couponCode ? `Cupom (${order.couponCode}): aplicado\n` : ''}${order.discount > 0 ? `Desconto Total: - R$ ${order.discount.toLocaleString('pt-BR')}\n` : ''}*TOTAL FINAL:* R$ ${order.total.toLocaleString('pt-BR')}
*Forma de Pagamento:* ${paymentLabel}

Gostaria de confirmar a reserva e combinar os detalhes de pagamento e entrega!`;
  }

  generateWhatsAppConciergeMessage(order: Order): string {
    return encodeURIComponent(this.formatWhatsAppOrderMessage(order));
  }
}

export const orderService = new OrderService();

import { useCallback, useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  Truck,
  Package,
  ArrowRight,
  Home,
  QrCode,
  Copy,
  Check,
  CreditCard,
  ExternalLink,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import ProductImageFallback from '@/components/catalog/ProductImageFallback';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatStoreCurrency } from '@/lib/productAdapter';
import { orderService } from '@/services/orderService';
import { Order, OrderPaymentDetails, OrderPaymentStatus, OrderStatus } from '@/types/order';

function isSafeExternalPaymentUrl(raw?: string | null): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') return true;
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

export const OrderConfirmation = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const [order, setOrder] = useState<Order | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [paymentActionError, setPaymentActionError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const stateOrder = (location.state as { order?: Order } | null)?.order;
    if (stateOrder) {
      setOrder(stateOrder);
    } else if (orderId) {
      const storedOrder = orderService.getOrderById(orderId);
      if (storedOrder) {
        setOrder(storedOrder);
      }
    }
  }, [orderId, location.state]);

  const syncOrderStatus = useCallback(
    async (silent = false) => {
      if (!order?.id || !order.orderAccessToken) return;
      if (!silent) setRefreshingStatus(true);
      try {
        const remote = await orderService.getOrderStatus(order.id, order.orderAccessToken);
        if (!remote) return;

        setOrder((prev) => {
          if (!prev) return prev;
          const mappedPayment: OrderPaymentDetails | null = remote.payment
            ? {
                id: remote.payment.id,
                provider: remote.payment.provider,
                externalId: remote.payment.external_id,
                method: remote.payment.method,
                status: remote.payment.status as OrderPaymentStatus,
                amount: Number(remote.payment.amount),
                pixPayload: remote.payment.pix_payload,
                qrCodeImage: remote.payment.qr_code_image,
                paymentUrl: remote.payment.payment_url,
                expiresAt: remote.payment.expires_at,
                mode:
                  remote.payment.provider === 'manual_atelier' ? 'assisted_fallback' : 'gateway',
              }
            : prev.paymentDetails ?? null;

          const next: Order = {
            ...prev,
            status: (remote.status as OrderStatus) || prev.status,
            paymentStatus: (remote.payment_status as OrderPaymentStatus) || prev.paymentStatus,
            paidAt: remote.paid_at ?? prev.paidAt ?? null,
            encriptaSyncStatus: remote.encripta_op_sync_status ?? prev.encriptaSyncStatus,
            paymentDetails: mappedPayment,
          };
          orderService.updateSessionOrder(next);
          return next;
        });
      } finally {
        if (!silent) setRefreshingStatus(false);
      }
    },
    [order?.id, order?.orderAccessToken],
  );

  // Polling leve enquanto aguarda confirmação de pagamento digital (para automaticamente ao concluir)
  useEffect(() => {
    if (!order?.id || !order.orderAccessToken) return;
    if (order.paymentMethod === 'concierge_whatsapp') return;

    void syncOrderStatus(true);

    const shouldPoll =
      order.status === 'pending' &&
      (!order.paymentStatus || order.paymentStatus === 'pending');

    if (!shouldPoll) return;

    const timer = window.setInterval(() => {
      void syncOrderStatus(true);
    }, 6000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, order?.orderAccessToken, order?.paymentMethod, order?.status, order?.paymentStatus]);

  const handleCopyPix = async () => {
    const code = order?.paymentDetails?.pixPayload;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      setCopiedPix(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!order?.id || !order.orderAccessToken) return;
    if (order.paymentMethod !== 'pix' && order.paymentMethod !== 'credit_card') return;

    setRetryingPayment(true);
    setPaymentActionError(null);
    try {
      const res = await orderService.createPayment(
        order.id,
        order.orderAccessToken,
        order.paymentMethod,
        order.installments,
      );
      setOrder((prev) => {
        if (!prev) return prev;
        const next: Order = {
          ...prev,
          paymentDetails: res.payment,
          paymentStatus: res.payment.status,
        };
        orderService.updateSessionOrder(next);
        return next;
      });
    } catch (err) {
      setPaymentActionError(
        err instanceof Error ? err.message : 'Não foi possível gerar a cobrança no momento.',
      );
    } finally {
      setRetryingPayment(false);
    }
  };

  const handleOpenWhatsApp = () => {
    if (!order) return;
    const encoded = orderService.generateWhatsAppConciergeMessage(order);
    window.open(`https://wa.me/5564984128963?text=${encoded}`, '_blank', 'noopener,noreferrer');
  };

  const effectivePaymentStatus = order?.paymentStatus || order?.paymentDetails?.status || 'pending';
  const isPaid = order?.status === 'paid' || effectivePaymentStatus === 'paid';
  const isFailed = effectivePaymentStatus === 'failed';
  const isExpired = effectivePaymentStatus === 'expired';
  const isRefunded = effectivePaymentStatus === 'refunded' || order?.status === 'cancelled';
  const isAssistedFallback =
    order?.paymentDetails?.mode === 'assisted_fallback' ||
    effectivePaymentStatus === 'awaiting_gateway_config';
  const safeCardUrl = isSafeExternalPaymentUrl(order?.paymentDetails?.paymentUrl)
    ? order?.paymentDetails?.paymentUrl || null
    : null;

  const statusLabel =
    order?.paymentMethod === 'concierge_whatsapp'
      ? 'Aguardando contato pelo WhatsApp'
      : isPaid
        ? 'Pagamento Confirmado — Pedido em Produção'
        : isRefunded
          ? 'Pagamento Estornado / Cancelado'
          : isFailed
            ? 'Pagamento Não Aprovado'
            : isExpired
              ? 'Cobrança Expirada'
              : isAssistedFallback
                ? 'Aguardando confirmação pelo ateliê'
                : 'Aguardando Confirmação de Pagamento';

  const statusColorClass = isPaid
    ? 'text-emerald-400'
    : isFailed || isExpired || isRefunded
      ? 'text-destructive'
      : 'text-tamboril-gold';

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-28 pb-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto shadow-lg">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <span className="text-xs uppercase tracking-widest text-tamboril-gold font-semibold">
              {isPaid ? 'Pagamento Confirmado' : 'Pedido Registrado'}
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
              {isPaid
                ? 'Pagamento Recebido com Sucesso!'
                : 'Parabéns! Sua Obra foi Reservada'}
            </h1>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Obrigado por escolher o trabalho do ateliê Tamboril em Iporá, Goiás.
            </p>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-card border border-border/80 shadow-manifesto-gold space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-border/80 gap-4">
              <div>
                <span className="text-xs text-muted-foreground">Número de Registro do Pedido</span>
                <p className="text-xl sm:text-2xl font-mono font-bold text-tamboril-gold">
                  {order ? order.orderNumber : orderId}
                </p>
              </div>
              <div className="text-left sm:text-right space-y-1">
                <span className="text-xs text-muted-foreground block">Status Atual</span>
                <p className={`text-sm font-semibold ${statusColorClass}`}>{statusLabel}</p>
                {order?.orderAccessToken && order.paymentMethod !== 'concierge_whatsapp' && (
                  <button
                    type="button"
                    onClick={() => void syncOrderStatus(false)}
                    disabled={refreshingStatus}
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-tamboril-gold transition-colors"
                  >
                    <RefreshCw className={`h-3 w-3 ${refreshingStatus ? 'animate-spin' : ''}`} />
                    {refreshingStatus ? 'Verificando...' : 'Atualizar status'}
                  </button>
                )}
              </div>
            </div>

            {order && (
              <div className="p-5 rounded-xl bg-tamboril-obsidian text-tamboril-cream border border-tamboril-gold/30 space-y-4 shadow-md">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-tamboril-gold font-serif font-bold text-sm">
                    {order.paymentMethod === 'pix' ? (
                      <QrCode className="h-4 w-4" />
                    ) : order.paymentMethod === 'credit_card' ? (
                      <CreditCard className="h-4 w-4" />
                    ) : (
                      <MessageCircle className="h-4 w-4" />
                    )}
                    {order.paymentMethod === 'pix'
                      ? isPaid
                        ? 'PIX confirmado'
                        : 'Pagamento via PIX'
                      : order.paymentMethod === 'credit_card'
                        ? isPaid
                          ? 'Cartão aprovado'
                          : 'Pagamento seguro no Cartão'
                        : 'Atendimento direto com o ateliê'}
                  </div>
                  <span className="text-emerald-400 font-mono text-xs font-bold">
                    Total: {formatStoreCurrency(order.total, order.currency || 'BRL')}
                  </span>
                </div>

                {/* Confirmação de pagamento */}
                {isPaid && (
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 space-y-1">
                    <p className="font-semibold">
                      Seu pagamento foi confirmado e o pedido entrou na fila de produção do ateliê.
                    </p>
                    {order.paidAt && (
                      <p className="text-[11px] opacity-80 font-mono">
                        Confirmado em: {new Date(order.paidAt).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                )}

                {/* PIX Copia e Cola + QR Code reais vindos do gateway */}
                {!isPaid && order.paymentMethod === 'pix' && order.paymentDetails?.pixPayload && (
                  <div className="space-y-3">
                    {order.paymentDetails.qrCodeImage && (
                      <div className="flex justify-center">
                        <div className="p-3 rounded-xl bg-white inline-block">
                          <img
                            src={order.paymentDetails.qrCodeImage}
                            alt="QR Code PIX do pedido"
                            className="w-44 h-44 object-contain"
                          />
                        </div>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <span className="text-[11px] text-tamboril-cream/70 block">
                        Código PIX Copia e Cola
                      </span>
                      <div className="p-2.5 rounded-lg bg-black/40 border border-border/60 font-mono text-[11px] break-all text-tamboril-cream/90 max-h-24 overflow-y-auto">
                        {order.paymentDetails.pixPayload}
                      </div>
                      <Button
                        type="button"
                        onClick={() => void handleCopyPix()}
                        className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold text-xs"
                      >
                        {copiedPix ? (
                          <>
                            <Check className="mr-2 h-4 w-4" />
                            Código PIX copiado!
                          </>
                        ) : (
                          <>
                            <Copy className="mr-2 h-4 w-4" />
                            Copiar código PIX
                          </>
                        )}
                      </Button>
                    </div>
                    {order.paymentDetails.expiresAt && (
                      <p className="text-[11px] text-tamboril-cream/60 text-center font-mono">
                        Válido até: {new Date(order.paymentDetails.expiresAt).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                )}

                {/* Link seguro de Cartão vindo do gateway */}
                {!isPaid && order.paymentMethod === 'credit_card' && safeCardUrl && (
                  <div className="space-y-3">
                    <p className="text-xs text-tamboril-cream/80 leading-relaxed font-light">
                      Clique abaixo para concluir o pagamento de {order.installments || 1}x no ambiente seguro do gateway oficial.
                    </p>
                    <Button
                      asChild
                      className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold text-xs"
                    >
                      <a href={safeCardUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Pagar com Cartão em Ambiente Seguro
                      </a>
                    </Button>
                  </div>
                )}

                {/* Falha/Expiração */}
                {(isFailed || isExpired) && (
                  <div className="p-3 rounded-lg bg-destructive/15 border border-destructive/40 text-xs text-red-200 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      {isExpired
                        ? 'Esta cobrança expirou. Você pode tentar gerar uma nova ou falar com o ateliê pelo WhatsApp.'
                        : 'O pagamento não foi aprovado. Tente novamente ou finalize o atendimento pelo WhatsApp.'}
                    </span>
                  </div>
                )}

                {/* Fallback assistido quando gateway não está configurado ou cobrança indisponível */}
                {!isPaid &&
                  order.paymentMethod !== 'concierge_whatsapp' &&
                  !order.paymentDetails?.pixPayload &&
                  !safeCardUrl && (
                    <div className="space-y-3">
                      <p className="text-xs text-tamboril-cream/80 leading-relaxed font-light">
                        {order.paymentMethod === 'pix'
                          ? 'Os dados PIX para este pedido serão confirmados diretamente pelo ateliê após conferência de disponibilidade e envio.'
                          : `Para proteger seus dados bancários, o link oficial de pagamento (${order.installments || 1}x) será enviado diretamente pelo ateliê Tamboril.`}
                      </p>
                      {paymentActionError && (
                        <p className="text-[11px] text-red-300">{paymentActionError}</p>
                      )}
                      {order.orderAccessToken && !isAssistedFallback && (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={retryingPayment}
                          onClick={() => void handleRetryPayment()}
                          className="w-full border-tamboril-gold/50 text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-obsidian text-xs"
                        >
                          <RefreshCw className={`mr-2 h-3.5 w-3.5 ${retryingPayment ? 'animate-spin' : ''}`} />
                          {retryingPayment ? 'Gerando cobrança...' : 'Tentar gerar cobrança novamente'}
                        </Button>
                      )}
                    </div>
                  )}

                {order.paymentMethod === 'concierge_whatsapp' && (
                  <p className="text-xs text-tamboril-cream/80 leading-relaxed font-light">
                    Os detalhes do pedido foram registrados. Clique abaixo para conversar com o ateliê e confirmar envio e pagamento.
                  </p>
                )}

                <Button
                  variant={
                    order.paymentMethod === 'concierge_whatsapp' || (!order.paymentDetails?.pixPayload && !safeCardUrl && !isPaid)
                      ? 'default'
                      : 'outline'
                  }
                  className={
                    order.paymentMethod === 'concierge_whatsapp' || (!order.paymentDetails?.pixPayload && !safeCardUrl && !isPaid)
                      ? 'w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold text-xs shadow-sm'
                      : 'w-full border-tamboril-gold/40 text-tamboril-gold hover:bg-tamboril-gold/10 text-xs'
                  }
                  onClick={handleOpenWhatsApp}
                >
                  <MessageCircle className="mr-2 h-4 w-4" />
                  Falar com o ateliê no WhatsApp
                </Button>

                {isAssistedFallback && (
                  <div className="flex justify-center">
                    <Badge variant="outline" className="text-[10px] border-tamboril-gold/40 text-tamboril-gold/90">
                      Atendimento Assistido TamborilArt
                    </Badge>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Próximos Passos do Ateliê
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-background border border-border/80 space-y-1">
                  <ShieldCheck className="h-4 w-4 text-tamboril-gold mb-1" />
                  <p className="font-bold text-foreground">1. Conferência</p>
                  <p className="text-[11px] text-muted-foreground font-light">
                    Alinhamento direto de disponibilidade e prazo.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background border border-border/80 space-y-1">
                  <Package className="h-4 w-4 text-tamboril-gold mb-1" />
                  <p className="font-bold text-foreground">2. Embalagem Gradil</p>
                  <p className="text-[11px] text-muted-foreground font-light">
                    Caixa de madeira sob medida para proteção total.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-background border border-border/80 space-y-1">
                  <Truck className="h-4 w-4 text-tamboril-gold mb-1" />
                  <p className="font-bold text-foreground">3. Despacho Seguro</p>
                  <p className="text-[11px] text-muted-foreground font-light">
                    Envio com código de rastreamento por transportadora.
                  </p>
                </div>
              </div>
            </div>

            {order && (
              <div className="pt-4 border-t border-border/80 space-y-3">
                <h4 className="font-serif font-bold text-foreground text-sm">Peças do Pedido</h4>
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div
                      key={item.itemKey || item.product.id}
                      className="flex gap-3 text-xs items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        {item.imageUrl || item.product.featuredImage ? (
                          <img
                            src={item.imageUrl || item.product.featuredImage}
                            alt={item.product.name}
                            className="w-12 h-12 rounded-lg object-cover bg-muted border border-border/80"
                          />
                        ) : (
                          <ProductImageFallback
                            compact
                            name={item.product.name}
                            className="w-12 h-12 rounded-lg shrink-0 border border-border/80"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-foreground">{item.product.name}</p>
                          <p className="text-[11px] text-muted-foreground font-light">
                            {item.variantTitle ? `${item.variantTitle} • ` : ''}
                            {item.product.woodType} • Qtd: {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-foreground">
                        {formatStoreCurrency(item.priceSnapshot * item.quantity, order.currency || 'BRL')}
                      </span>
                    </div>
                  ))}
                </div>

                {order.couponCode && (
                  <p className="text-xs text-emerald-400 font-mono">
                    Cupom aplicado: {order.couponCode}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              variant="outline"
              className="border-border/80 hover:border-tamboril-gold text-foreground hover:text-tamboril-gold"
            >
              <Link to="/">
                <Home className="mr-2 h-4 w-4" />
                Voltar à Página Inicial
              </Link>
            </Button>
            <Button
              asChild
              className="bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold shadow-manifesto-gold"
            >
              <Link to="/catalogo">
                Explorar Mais Obras
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
};

export default OrderConfirmation;

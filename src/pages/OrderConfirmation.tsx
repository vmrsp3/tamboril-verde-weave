import { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  Truck,
  Package,
  ArrowRight,
  Copy,
  Check,
  Home,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import ProductImageFallback from '@/components/catalog/ProductImageFallback';
import { Button } from '@/components/ui/button';
import { formatStoreCurrency } from '@/lib/productAdapter';
import { orderService } from '@/services/orderService';
import { Order } from '@/types/order';

export const OrderConfirmation = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const [order, setOrder] = useState<Order | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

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

  const handleCopyPix = () => {
    if (!order) return;
    const pixCode = `00020126580014BR.GOV.BCB.PIX0136tamborilart-ipora-go-pix-key5204000053039865406${order.total.toFixed(
      2,
    )}5802BR5916TAMBORILART ATELIE6005IPORA62070503***6304`;
    navigator.clipboard.writeText(pixCode);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 3000);
  };

  const handleOpenWhatsApp = () => {
    if (!order) return;
    const encoded = orderService.generateWhatsAppConciergeMessage(order);
    window.open(
      `https://api.whatsapp.com/send/?phone=5564984128963&text=${encoded}&type=phone_number&app_absent=0`,
      '_blank',
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-28 pb-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto shadow-lg animate-bounce">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <span className="text-xs uppercase tracking-widest text-tamboril-gold font-semibold">
              Aquisição Confirmada
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
              Parabéns! Sua Obra foi Reservada
            </h1>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Obrigado por valorizar a alta marcenaria brasileira e o propósito de resgatar raízes centenárias do Cerrado em arte atemporal.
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
              <div className="text-left sm:text-right">
                <span className="text-xs text-muted-foreground">Status Atual</span>
                <p className="text-sm font-semibold text-emerald-400">
                  {order?.paymentMethod === 'concierge_whatsapp'
                    ? 'Aguardando Contato do Concierge'
                    : 'Pagamento em Processamento'}
                </p>
              </div>
            </div>

            {order?.paymentMethod === 'concierge_whatsapp' && (
              <div className="p-5 rounded-xl bg-tamboril-obsidian text-tamboril-cream border border-tamboril-gold/30 space-y-3 shadow-md">
                <div className="flex items-center gap-2 text-tamboril-gold font-serif font-bold text-sm">
                  <MessageCircle className="h-4 w-4" />
                  Atendimento Concierge em Andamento
                </div>
                <p className="text-xs text-tamboril-cream/80 leading-relaxed font-light">
                  Os detalhes do seu pedido foram encaminhados diretamente ao nosso ateliê em Iporá-GO. Se a janela do WhatsApp não tiver aberto automaticamente, clique no botão abaixo para iniciar o diálogo.
                </p>
                <Button
                  className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold text-xs shadow-sm"
                  onClick={handleOpenWhatsApp}
                >
                  <MessageCircle className="mr-2 h-4 w-4" />
                  Abrir WhatsApp do Concierge da TamborilArt
                </Button>
              </div>
            )}

            {order?.paymentMethod === 'pix' && (
              <div className="p-5 rounded-xl bg-card border border-border/80 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                  <span>Chave PIX Copia e Cola</span>
                  <span className="text-emerald-400 font-mono font-bold">
                    Total: {formatStoreCurrency(order.total, order.currency || 'BRL')}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={`00020126580014BR.GOV.BCB.PIX0136tamborilart-ipora-go-pix-key5204000053039865406${order.total.toFixed(
                      2,
                    )}5802BR`}
                    className="flex-1 bg-background border border-border/80 rounded-lg px-3 text-xs font-mono text-muted-foreground"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 text-xs border-border/80"
                    onClick={handleCopyPix}
                  >
                    {copiedPix ? <Check className="h-4 w-4 text-emerald-400 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                    {copiedPix ? 'Copiado!' : 'Copiar'}
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Próximos Passos do Ateliê
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-background border border-border/80 space-y-1">
                  <ShieldCheck className="h-4 w-4 text-tamboril-gold mb-1" />
                  <p className="font-bold text-foreground">1. Certificado Físico</p>
                  <p className="text-[11px] text-muted-foreground font-light">
                    Emissão e assinatura manual com lacre de cera.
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

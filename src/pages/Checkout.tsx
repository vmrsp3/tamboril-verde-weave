import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  MessageCircle,
  CreditCard,
  QrCode,
  Check,
  ArrowLeft,
  Lock,
  ChevronRight,
  Tag,
  Truck,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import ProductImageFallback from '@/components/catalog/ProductImageFallback';
import { useCart } from '@/hooks/useCart';
import { useStoreManifest } from '@/hooks/useStoreManifest';
import { formatStoreCurrency } from '@/lib/productAdapter';
import { normalizeWeightKg } from '@/lib/shippingDimensions';
import { orderService } from '@/services/orderService';
import { calculateShipping } from '@/services/shippingService';
import { ShippingQuote } from '@/types/cart';
import { CreateOrderDTO, PaymentMethod } from '@/types/order';

export const Checkout = () => {
  const {
    items,
    subtotal,
    shippingPrice,
    appliedCoupon,
    couponDiscount,
    total,
    totalPix,
    shippingQuote,
    setShippingQuote,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useCart();

  const { manifest } = useStoreManifest();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerDocument, setCustomerDocument] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('GO');
  const [calculatingFreight, setCalculatingFreight] = useState(false);
  const [availableQuotes, setAvailableQuotes] = useState<ShippingQuote[]>([]);
  const lastQuotedCepRef = useRef<string>('');

  const [couponCode, setCouponCode] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('concierge_whatsapp');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [installments, setInstallments] = useState(1);

  const currency = manifest.currency || 'BRL';
  const locale = manifest.locale || 'pt-BR';
  const finalTotal = paymentMethod === 'pix' ? totalPix : total;

  const totalWeightKg = items.reduce(
    (sum, i) =>
      sum +
      normalizeWeightKg(i.dimensions || i.product.canonicalDimensions, i.product.weightKg || 1) *
        i.quantity,
    0,
  );

  const runShippingQuote = async (cleanZip: string) => {
    setCalculatingFreight(true);
    setErrorMessage(null);
    try {
      const quotes = await calculateShipping(cleanZip, Math.max(0.1, totalWeightKg), {
        originZip: manifest.shipping_origin_zip,
        items,
      });
      setAvailableQuotes(quotes);
      lastQuotedCepRef.current = cleanZip;
      if (quotes.length > 0) {
        const preserved = shippingQuote
          ? quotes.find((q) => q.serviceId === shippingQuote.serviceId)
          : undefined;
        setShippingQuote(preserved || quotes[0]);
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Falha ao calcular frete.');
    } finally {
      setCalculatingFreight(false);
    }
  };

  useEffect(() => {
    const cleanZip = cep.replace(/\D/g, '');
    if (cleanZip.length === 8 && cleanZip !== lastQuotedCepRef.current && items.length > 0) {
      void runShippingQuote(cleanZip);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cep, items.length]);

  const handleRecalculateShipping = async () => {
    const cleanZip = cep.replace(/\D/g, '');
    if (cleanZip.length !== 8) {
      setErrorMessage('Informe um CEP válido com 8 dígitos para calcular o frete.');
      return;
    }
    await runShippingQuote(cleanZip);
  };

  const handleApplyCoupon = async () => {
    setValidatingCoupon(true);
    setCouponFeedback(null);
    const res = await applyCoupon(couponCode, customerDocument || customerEmail || null);
    setValidatingCoupon(false);
    if (res.ok) {
      setCouponCode('');
      setCouponFeedback(res.message);
    } else {
      setCouponFeedback(res.message);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (!customerName || !customerEmail || !customerPhone || !customerDocument) {
      setErrorMessage('Por favor, preencha todos os dados pessoais obrigatórios.');
      return;
    }

    if (!street || !number || !neighborhood || !city || !state || !cep) {
      setErrorMessage('Por favor, preencha o endereço de entrega completo.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      let resolvedQuote = shippingQuote;
      if (!resolvedQuote) {
        const quotes = await calculateShipping(cep, Math.max(0.1, totalWeightKg), {
          originZip: manifest.shipping_origin_zip,
          items,
        });
        resolvedQuote = quotes[0];
      }

      const orderPayload: CreateOrderDTO = {
        customer: {
          fullName: customerName,
          email: customerEmail,
          phone: customerPhone,
          document: customerDocument,
          address: {
            street,
            number,
            complement: complement || undefined,
            neighborhood,
            city,
            state,
            zipCode: cep,
          },
          notes: orderNotes || 'Pedido gerado na Loja Virtual Oficial TamborilArt',
        },
        items,
        shipping: resolvedQuote,
        paymentMethod,
        installments: paymentMethod === 'credit_card' ? installments : 1,
        coupon: appliedCoupon,
        currency,
        notes: orderNotes || 'Pedido gerado na Loja Virtual Oficial TamborilArt',
      };

      const createdOrder = await orderService.createOrder(orderPayload);

      if (
        (paymentMethod === 'pix' || paymentMethod === 'credit_card') &&
        createdOrder.orderAccessToken
      ) {
        try {
          const paymentResult = await orderService.createPayment(
            createdOrder.id,
            createdOrder.orderAccessToken,
            paymentMethod,
            paymentMethod === 'credit_card' ? installments : 1,
          );
          createdOrder.paymentDetails = paymentResult.payment;
          createdOrder.paymentStatus = paymentResult.payment.status;
          orderService.updateSessionOrder(createdOrder);
        } catch {
          // Mantém o pedido criado no D1 para exibição e nova tentativa / fallback WhatsApp
          createdOrder.paymentDetails = null;
        }
      }

      if (paymentMethod === 'concierge_whatsapp') {
        const encoded = orderService.generateWhatsAppConciergeMessage(createdOrder);
        const url = `https://wa.me/5564984128963?text=${encoded}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      }

      clearCart();
      navigate(`/pedido-confirmado/${createdOrder.id}`, { state: { order: createdOrder } });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar pedido. Tente novamente.';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-32 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-tamboril-gold/15 text-tamboril-gold flex items-center justify-center mx-auto">
            <Lock className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Sua sacola está vazia</h1>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Para finalizar um pedido, selecione ao menos uma peça da coleção.
          </p>
          <Button asChild className="bg-tamboril-gold text-tamboril-obsidian font-semibold">
            <Link to="/catalogo">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar ao catálogo
            </Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-24">
        <div className="border-b border-border bg-background py-4 mb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center space-x-2 text-xs text-muted-foreground">
              <Link to="/" className="hover:text-tamboril-gold transition-colors">
                Início
              </Link>
              <ChevronRight className="h-3 w-3" />
              <Link to="/catalogo" className="hover:text-tamboril-gold transition-colors">
                Catálogo
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground font-medium">Finalização do Pedido</span>
            </nav>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <span className="text-xs uppercase tracking-widest text-tamboril-gold font-semibold">
              Ambiente Seguro
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground mt-1">
              Finalização da Aquisição
            </h1>
          </div>

          {errorMessage && (
            <div className="mb-8 p-4 rounded-xl bg-destructive/10 border border-destructive text-destructive text-sm">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmitOrder}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-7 space-y-8">
                {/* 1. Dados Pessoais */}
                <div className="p-6 rounded-2xl bg-card border border-border/80 space-y-4">
                  <h2 className="text-lg font-serif font-bold text-foreground flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-tamboril-gold/20 text-tamboril-gold text-xs flex items-center justify-center font-sans font-bold">
                      1
                    </span>
                    Dados do Comprador
                  </h2>
                  <p className="text-xs text-muted-foreground font-light">
                    Necessários para registro do pedido e combinação de envio com o ateliê.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-foreground block mb-1">Nome Completo</label>
                      <Input
                        required
                        type="text"
                        placeholder="Nome completo do titular"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="text-xs bg-background border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-1">E-mail</label>
                      <Input
                        required
                        type="email"
                        placeholder="seu@email.com"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="text-xs bg-background border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-1">WhatsApp / Telefone</label>
                      <Input
                        required
                        type="tel"
                        placeholder="(64) 99999-9999"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="text-xs bg-background font-mono border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-foreground block mb-1">CPF ou CNPJ</label>
                      <Input
                        required
                        type="text"
                        placeholder="000.000.000-00"
                        value={customerDocument}
                        onChange={(e) => setCustomerDocument(e.target.value)}
                        className="text-xs bg-background font-mono border-border/80 focus:border-tamboril-gold"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Endereço de Entrega */}
                <div className="p-6 rounded-2xl bg-card border border-border/80 space-y-4">
                  <h2 className="text-lg font-serif font-bold text-foreground flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-tamboril-gold/20 text-tamboril-gold text-xs flex items-center justify-center font-sans font-bold">
                      2
                    </span>
                    Endereço de Entrega
                  </h2>
                  <p className="text-xs text-muted-foreground font-light">
                    Informe o endereço de entrega para consultar as opções de frete ou retirada no ateliê.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-1">CEP</label>
                      <div className="flex gap-1.5">
                        <Input
                          required
                          type="text"
                          maxLength={9}
                          placeholder="76200-000"
                          value={cep}
                          onChange={(e) => setCep(e.target.value)}
                          className="text-xs bg-background font-mono border-border/80 focus:border-tamboril-gold"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleRecalculateShipping}
                          disabled={calculatingFreight}
                          className="shrink-0 text-[11px] px-2.5 border-border/80"
                          title="Calcular Frete"
                        >
                          <Truck className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-foreground block mb-1">Logradouro / Rua</label>
                      <Input
                        required
                        type="text"
                        placeholder="Rua, Avenida, Praça..."
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        className="text-xs bg-background border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-1">Número</label>
                      <Input
                        required
                        type="text"
                        placeholder="123"
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        className="text-xs bg-background font-mono border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-foreground block mb-1">Complemento (opcional)</label>
                      <Input
                        type="text"
                        placeholder="Apto 42, Bloco B..."
                        value={complement}
                        onChange={(e) => setComplement(e.target.value)}
                        className="text-xs bg-background border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-1">Bairro</label>
                      <Input
                        required
                        type="text"
                        placeholder="Bairro"
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="text-xs bg-background border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-1">Cidade</label>
                      <Input
                        required
                        type="text"
                        placeholder="Cidade"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="text-xs bg-background border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-1">Estado</label>
                      <select
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-xs text-foreground focus:outline-none focus:border-tamboril-gold"
                      >
                        {[
                          'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
                          'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
                          'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
                        ].map((uf) => (
                          <option key={uf} value={uf}>
                            {uf}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="text-xs font-semibold text-foreground block mb-1">
                        Observações de Entrega (opcional)
                      </label>
                      <Input
                        type="text"
                        placeholder="Ex.: Restrição de horário de recebimento ou observação para a transportadora"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        className="text-xs bg-background border-border/80 focus:border-tamboril-gold"
                      />
                    </div>

                    {availableQuotes.length > 0 && (
                      <div className="sm:col-span-3 pt-3 border-t border-border/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <Truck className="h-3.5 w-3.5 text-tamboril-gold" />
                            Opções de Entrega Disponíveis
                          </span>
                          {calculatingFreight && (
                            <span className="text-[11px] text-muted-foreground">Atualizando...</span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {availableQuotes.map((q) => {
                            const selected = shippingQuote?.serviceId === q.serviceId;
                            return (
                              <label
                                key={q.serviceId}
                                className={`p-3 rounded-xl border flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                                  selected
                                    ? 'border-tamboril-gold bg-tamboril-gold/10'
                                    : 'border-border/80 bg-background hover:border-tamboril-gold/40'
                                }`}
                              >
                                <div className="flex items-start gap-2.5">
                                  <input
                                    type="radio"
                                    name="shippingQuote"
                                    checked={selected}
                                    onChange={() => setShippingQuote(q)}
                                    className="mt-0.5 accent-tamboril-gold"
                                  />
                                  <div className="space-y-0.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-xs font-semibold text-foreground">
                                        {q.serviceId === 'pickup_at_atelier'
                                          ? 'Retirada no Ateliê (Iporá, GO)'
                                          : q.carrierName}
                                      </span>
                                      {q.quoteType === 'estimated' && (
                                        <Badge
                                          variant="outline"
                                          className="text-[9px] border-tamboril-gold/50 text-tamboril-gold"
                                        >
                                          Estimativa
                                        </Badge>
                                      )}
                                      {q.quoteType === 'pickup' && (
                                        <Badge
                                          variant="outline"
                                          className="text-[9px] border-emerald-700 text-emerald-400"
                                        >
                                          Grátis
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground font-light">
                                      {q.serviceName} • {q.estimatedDaysMin} a {q.estimatedDaysMax} dias úteis
                                    </p>
                                  </div>
                                </div>
                                <span className="text-xs font-mono font-bold text-foreground shrink-0">
                                  {q.price === 0
                                    ? 'Grátis'
                                    : formatStoreCurrency(q.price, currency, locale)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Forma de Pagamento & Fechamento */}
                <div className="p-6 rounded-2xl bg-card border border-border/80 space-y-4">
                  <h2 className="text-lg font-serif font-bold text-foreground flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-tamboril-gold/20 text-tamboril-gold text-xs flex items-center justify-center font-sans font-bold">
                      3
                    </span>
                    Modalidade de Fechamento do Pedido
                  </h2>

                  <div className="grid grid-cols-1 gap-3 pt-2">
                    <label
                      className={`p-4 rounded-xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                        paymentMethod === 'concierge_whatsapp'
                          ? 'border-tamboril-gold bg-tamboril-gold/10'
                          : 'border-border/80 bg-background hover:border-tamboril-gold/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'concierge_whatsapp'}
                        onChange={() => setPaymentMethod('concierge_whatsapp')}
                        className="mt-1 text-tamboril-gold focus:ring-tamboril-gold accent-tamboril-gold"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <MessageCircle className="h-4 w-4 text-emerald-400" />
                          <span className="font-bold text-sm text-foreground">
                            Atendimento direto pelo WhatsApp
                          </span>
                          <Badge className="bg-tamboril-gold text-tamboril-obsidian text-[10px] font-bold">
                            Recomendado
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed font-light">
                          Converse diretamente com o ateliê Tamboril para confirmar detalhes da peça, prazo, envio e pagamento.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`p-4 rounded-xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                        paymentMethod === 'pix'
                          ? 'border-tamboril-gold bg-tamboril-gold/10'
                          : 'border-border/80 bg-background hover:border-tamboril-gold/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'pix'}
                        onChange={() => setPaymentMethod('pix')}
                        className="mt-1 text-tamboril-gold focus:ring-tamboril-gold accent-tamboril-gold"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <QrCode className="h-4 w-4 text-emerald-400" />
                          <span className="font-bold text-sm text-foreground">
                            PIX à Vista (com desconto imediato)
                          </span>
                          <span className="text-xs font-semibold text-emerald-400 font-mono">
                            {formatStoreCurrency(totalPix, currency, locale)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed font-light">
                          Chave PIX e código Copia e Cola gerados instantaneamente após a confirmação.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`p-4 rounded-xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                        paymentMethod === 'credit_card'
                          ? 'border-tamboril-gold bg-tamboril-gold/10'
                          : 'border-border/80 bg-background hover:border-tamboril-gold/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'credit_card'}
                        onChange={() => setPaymentMethod('credit_card')}
                        className="mt-1 text-tamboril-gold focus:ring-tamboril-gold accent-tamboril-gold"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-tamboril-gold" />
                          <span className="font-bold text-sm text-foreground">
                            Cartão de Crédito (em até 10x sem juros)
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed font-light">
                          Processamento seguro com parcelas fixas sem acréscimo.
                        </p>
                      </div>
                    </label>
                  </div>

                  {paymentMethod === 'credit_card' && (
                    <div className="p-4 rounded-xl bg-background border border-border/80 space-y-4 animate-fade-in-up mt-4">
                      <div className="flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed bg-card border border-tamboril-gold/25 rounded-lg p-3">
                        <Lock className="h-4 w-4 text-tamboril-gold shrink-0 mt-0.5" />
                        <span>
                          Por segurança, nenhum dado de cartão é digitado neste formulário. Após confirmar o pedido, o ateliê envia o link oficial de pagamento.
                        </span>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-foreground block mb-1">Preferência de Parcelamento</label>
                        <select
                          value={installments}
                          onChange={(e) => setInstallments(Number(e.target.value))}
                          className="w-full h-10 px-3 rounded-md border border-border/80 bg-card text-xs text-foreground focus:outline-none focus:border-tamboril-gold"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n}>
                              {n}x de {formatStoreCurrency(total / n, currency, locale)} sem juros
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Order Summary */}
              <div className="lg:col-span-5 space-y-6">
                <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-manifesto-gold space-y-6 sticky top-28">
                  <h3 className="font-serif font-bold text-foreground text-lg pb-3 border-b border-border/80">
                    Resumo do Pedido ({items.length} {items.length === 1 ? 'peça' : 'peças'})
                  </h3>

                  <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <div key={item.itemKey} className="flex gap-3 text-xs">
                        {item.imageUrl || item.product.featuredImage ? (
                          <img
                            src={item.imageUrl || item.product.featuredImage}
                            alt={item.product.name}
                            className="w-14 h-14 rounded-lg object-cover bg-muted shrink-0 border border-border/80"
                          />
                        ) : (
                          <ProductImageFallback
                            compact
                            name={item.product.name}
                            className="w-14 h-14 rounded-lg shrink-0 border border-border/80"
                          />
                        )}
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="font-serif font-bold text-foreground line-clamp-1">
                              {item.product.name}
                            </h4>
                            <p className="text-[11px] text-muted-foreground">
                              {item.variantTitle ? `${item.variantTitle} • ` : ''}
                              {item.product.woodType}
                            </p>
                            {item.product.isUnique && (
                              <span className="text-[10px] text-tamboril-gold font-medium">Exemplar Único</span>
                            )}
                          </div>
                          <div className="flex justify-between items-center text-foreground font-mono">
                            <span className="text-muted-foreground">Qtd: {item.quantity}</span>
                            <span className="font-bold">
                              {formatStoreCurrency(item.priceSnapshot * item.quantity, currency, locale)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Cupom no Checkout */}
                  <div className="pt-3 border-t border-border/80 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                      <span className="flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5 text-tamboril-gold" />
                        Cupom de Desconto
                      </span>
                      {appliedCoupon && (
                        <button
                          type="button"
                          onClick={removeCoupon}
                          className="text-[11px] text-destructive hover:underline"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                    {!appliedCoupon && (
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          placeholder="Código promocional"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                          className="text-xs h-9 font-mono uppercase bg-background border-border/80"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={validatingCoupon || !couponCode.trim()}
                          onClick={handleApplyCoupon}
                          className="text-xs h-9 border-border/80"
                        >
                          {validatingCoupon ? '...' : 'Aplicar'}
                        </Button>
                      </div>
                    )}
                    {couponFeedback && (
                      <p className={`text-[11px] ${appliedCoupon ? 'text-emerald-400' : 'text-destructive'}`}>
                        {couponFeedback}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2 pt-4 border-t border-border/80 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal das Obras</span>
                      <span className="font-mono">{formatStoreCurrency(subtotal, currency, locale)}</span>
                    </div>

                    {couponDiscount > 0 && (
                      <div className="flex justify-between text-emerald-400 font-medium">
                        <span>Cupom ({appliedCoupon?.code})</span>
                        <span className="font-mono">- {formatStoreCurrency(couponDiscount, currency, locale)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-muted-foreground">
                      <span>{shippingQuote?.isSpecializedFurniture ? 'Frete Especializado' : 'Frete'}</span>
                      <span className="font-mono">
                        {shippingQuote
                          ? shippingPrice === 0
                            ? 'Grátis'
                            : formatStoreCurrency(shippingPrice, currency, locale)
                          : 'A calcular / Incluso'}
                      </span>
                    </div>

                    {paymentMethod === 'pix' && total - totalPix > 0 && (
                      <div className="flex justify-between text-emerald-400 font-semibold">
                        <span>Desconto Especial no PIX</span>
                        <span className="font-mono">- {formatStoreCurrency(total - totalPix, currency, locale)}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-baseline pt-3 border-t border-border/80 text-foreground">
                      <span className="text-base font-serif font-bold">Total a Pagar</span>
                      <span className="text-2xl font-mono font-bold text-foreground">
                        {formatStoreCurrency(finalTotal, currency, locale)}
                      </span>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold text-sm h-14 shadow-manifesto-gold"
                  >
                    {submitting ? (
                      'Registrando Pedido...'
                    ) : paymentMethod === 'concierge_whatsapp' ? (
                      <>
                        <MessageCircle className="mr-2 h-5 w-5" />
                        Finalizar pelo WhatsApp
                      </>
                    ) : (
                      <>
                        <Check className="mr-2 h-5 w-5" />
                        Confirmar e Concluir Pedido
                      </>
                    )}
                  </Button>

                  <div className="p-4 rounded-xl bg-tamboril-obsidian text-tamboril-cream border border-tamboril-gold/30 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-semibold text-tamboril-gold">
                      <ShieldCheck className="h-4 w-4" />
                      Atendimento direto Tamboril
                    </div>
                    <p className="text-[11px] text-tamboril-cream/70 leading-relaxed font-light">
                      Cada pedido é conferido diretamente pelo ateliê em Iporá, GO. Condições de envio e prazo são confirmadas antes do pagamento.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
};

export default Checkout;

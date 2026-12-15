import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Truck, 
  MessageCircle, 
  CreditCard, 
  QrCode, 
  Check, 
  ArrowLeft, 
  Lock, 
  Sparkles,
  TreePine,
  ChevronRight
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useCart } from '@/hooks/useCart';
import { orderService } from '@/services/orderService';
import { CreateOrderInput, PaymentMethod } from '@/types/order';

export const Checkout = () => {
  const { items, subtotal, shippingPrice, total, totalPix, shippingQuote, clearCart } = useCart();
  const navigate = useNavigate();

  // Estados do formulário
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerDocument, setCustomerDocument] = useState('');

  // Endereço
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('GO');

  // Método de pagamento selecionado
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('concierge_assisted');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Cartão simulado
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [installments, setInstallments] = useState(1);

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const finalTotal = paymentMethod === 'pix' ? totalPix : total;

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
      const orderPayload: CreateOrderInput = {
        customer: {
          name: customerName,
          email: customerEmail,
          phone: customerPhone,
          document: customerDocument,
        },
        shippingAddress: {
          street,
          number,
          complement: complement || undefined,
          neighborhood,
          city,
          state,
          zipCode: cep,
        },
        items,
        shippingQuote: shippingQuote || {
          serviceId: 'carrier_specialized',
          serviceName: 'Transportadora Especializada (Gradil de Madeira & Seguro Total)',
          price: shippingPrice,
          estimatedDaysMin: 5,
          estimatedDaysMax: 10,
          carrierName: 'Expresso Cargas Especiais',
          isSpecializedFurniture: true,
        },
        paymentMethod,
        notes: 'Pedido gerado na Loja Virtual Oficial TamborilArt',
      };

      const createdOrder = await orderService.createOrder(orderPayload);

      // Se for fechamento assistido por Concierge, abre o WhatsApp com a mensagem formatada
      if (paymentMethod === 'concierge_assisted') {
        const whatsappMsg = orderService.formatWhatsAppOrderMessage(createdOrder);
        const url = `https://api.whatsapp.com/send/?phone=5564984128963&text=${encodeURIComponent(whatsappMsg)}&type=phone_number&app_absent=0`;
        window.open(url, '_blank');
      }

      // Limpar sacola e navegar para página de confirmação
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
            Para finalizar um pedido, selecione ao menos uma obra em nosso acervo autoral.
          </p>
          <Button asChild className="bg-tamboril-gold text-tamboril-obsidian font-semibold">
            <Link to="/catalogo">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Explorar Catálogo de Obras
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
        {/* Breadcrumb Header */}
        <div className="border-b border-border bg-background py-4 mb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center space-x-2 text-xs text-muted-foreground">
              <Link to="/" className="hover:text-tamboril-gold transition-colors">Início</Link>
              <ChevronRight className="h-3 w-3" />
              <Link to="/catalogo" className="hover:text-tamboril-gold transition-colors">Catálogo</Link>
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
              
              {/* Left Column: Form Fields */}
              <div className="lg:col-span-7 space-y-8">
                
                {/* 1. Dados Pessoais */}
                <div className="p-6 rounded-2xl bg-card border border-border/80 space-y-4">
                  <h2 className="text-lg font-serif font-bold text-foreground flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-tamboril-gold/20 text-tamboril-gold text-xs flex items-center justify-center font-sans font-bold">1</span>
                    Dados do Comprador / Colecionador
                  </h2>
                  <p className="text-xs text-muted-foreground font-light">
                    Necessários para emissão da nota fiscal, apólice de transporte e certificado de autenticidade.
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
                    <span className="w-6 h-6 rounded-full bg-tamboril-gold/20 text-tamboril-gold text-xs flex items-center justify-center font-sans font-bold">2</span>
                    Endereço de Entrega
                  </h2>
                  <p className="text-xs text-muted-foreground font-light">
                    Destino para entrega especializada em gradil de madeira sob medida.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div>
                      <label className="text-xs font-semibold text-foreground block mb-1">CEP</label>
                      <Input
                        required
                        type="text"
                        maxLength={9}
                        placeholder="76200-000"
                        value={cep}
                        onChange={(e) => setCep(e.target.value)}
                        className="text-xs bg-background font-mono border-border/80 focus:border-tamboril-gold"
                      />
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
                        {['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map((uf) => (
                          <option key={uf} value={uf}>{uf}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* 3. Forma de Pagamento & Fechamento */}
                {/* 3. Forma de Pagamento & Fechamento */}
                <div className="p-6 rounded-2xl bg-card border border-border/80 space-y-4">
                  <h2 className="text-lg font-serif font-bold text-foreground flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-tamboril-gold/20 text-tamboril-gold text-xs flex items-center justify-center font-sans font-bold">3</span>
                    Modalidade de Fechamento do Pedido
                  </h2>

                  <div className="grid grid-cols-1 gap-3 pt-2">
                    {/* Opção A: Concierge VIP (WhatsApp) */}
                    <label 
                      className={`p-4 rounded-xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                        paymentMethod === 'concierge_assisted'
                          ? 'border-tamboril-gold bg-tamboril-gold/10'
                          : 'border-border/80 bg-background hover:border-tamboril-gold/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'concierge_assisted'}
                        onChange={() => setPaymentMethod('concierge_assisted')}
                        className="mt-1 text-tamboril-gold focus:ring-tamboril-gold accent-tamboril-gold"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <MessageCircle className="h-4 w-4 text-emerald-400" />
                          <span className="font-bold text-sm text-foreground">
                            Fechamento Assistido por Concierge VIP (WhatsApp)
                          </span>
                          <Badge className="bg-tamboril-gold text-tamboril-obsidian text-[10px] font-bold">
                            Recomendado
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed font-light">
                          Converse diretamente com o artesão ou concierge da TamborilArt. Alinhe detalhes de entrega personalizada, agendamento de transporte e confirme seu pagamento com total segurança.
                        </p>
                      </div>
                    </label>

                    {/* Opção B: PIX Direto com Desconto */}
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
                            {formatCurrency(totalPix)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed font-light">
                          Chave PIX e código Copia e Cola gerados instantaneamente após a confirmação.
                        </p>
                      </div>
                    </label>

                    {/* Opção C: Cartão de Crédito */}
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

                  {/* Campos do Cartão (se selecionado) */}
                  {paymentMethod === 'credit_card' && (
                    <div className="p-4 rounded-xl bg-background border border-border/80 space-y-4 animate-fade-in-up mt-4">
                      <div>
                        <label className="text-xs font-semibold text-foreground block mb-1">Número do Cartão</label>
                        <Input
                          required
                          type="text"
                          maxLength={19}
                          placeholder="0000 0000 0000 0000"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          className="text-xs font-mono bg-card border-border/80 focus:border-tamboril-gold"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-foreground block mb-1">Nome Impresso no Cartão</label>
                        <Input
                          required
                          type="text"
                          placeholder="NOME COMO NO CARTÃO"
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                          className="text-xs bg-card border-border/80 focus:border-tamboril-gold"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold text-foreground block mb-1">Validade (MM/AA)</label>
                          <Input
                            required
                            type="text"
                            maxLength={5}
                            placeholder="12/28"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            className="text-xs font-mono bg-card border-border/80 focus:border-tamboril-gold"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-foreground block mb-1">CVV</label>
                          <Input
                            required
                            type="text"
                            maxLength={4}
                            placeholder="123"
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            className="text-xs font-mono bg-card border-border/80 focus:border-tamboril-gold"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-foreground block mb-1">Opção de Parcelamento</label>
                        <select
                          value={installments}
                          onChange={(e) => setInstallments(Number(e.target.value))}
                          className="w-full h-10 px-3 rounded-md border border-border/80 bg-card text-xs text-foreground focus:outline-none focus:border-tamboril-gold"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n}>
                              {n}x de {formatCurrency(total / n)} sem juros
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

              </div>

              {/* Right Column: Order Summary & Action */}
              <div className="lg:col-span-5 space-y-6">
                <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-manifesto-gold space-y-6 sticky top-28">
                  <h3 className="font-serif font-bold text-foreground text-lg pb-3 border-b border-border/80">
                    Resumo do Pedido ({items.length} {items.length === 1 ? 'peça' : 'peças'})
                  </h3>

                  {/* Items List */}
                  <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <div key={item.product.id} className="flex gap-3 text-xs">
                        <img 
                          src={item.product.featuredImage} 
                          alt={item.product.name}
                          className="w-14 h-14 rounded-lg object-cover bg-muted shrink-0 border border-border/80"
                        />
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="font-serif font-bold text-foreground line-clamp-1">
                              {item.product.name}
                            </h4>
                            <p className="text-[11px] text-muted-foreground">
                              {item.product.woodType}
                            </p>
                            {item.product.isUnique && (
                              <span className="text-[10px] text-tamboril-gold font-medium">
                                Exemplar Único
                              </span>
                            )}
                          </div>
                          <div className="flex justify-between items-center text-foreground font-mono">
                            <span className="text-muted-foreground">Qtd: {item.quantity}</span>
                            <span className="font-bold">{formatCurrency(item.priceSnapshot * item.quantity)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Financial Breakdown */}
                  <div className="space-y-2 pt-4 border-t border-border/80 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal das Obras</span>
                      <span className="font-mono">{formatCurrency(subtotal)}</span>
                    </div>

                    <div className="flex justify-between text-muted-foreground">
                      <span>Frete Especializado</span>
                      <span className="font-mono">
                        {shippingPrice > 0 ? formatCurrency(shippingPrice) : 'Incluso / Grátis'}
                      </span>
                    </div>

                    {paymentMethod === 'pix' && (
                      <div className="flex justify-between text-emerald-400 font-semibold">
                        <span>Desconto Especial no PIX</span>
                        <span className="font-mono">- {formatCurrency(total - totalPix)}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-baseline pt-3 border-t border-border/80 text-foreground">
                      <span className="text-base font-serif font-bold">Total a Pagar</span>
                      <span className="text-2xl font-mono font-bold text-foreground">
                        {formatCurrency(finalTotal)}
                      </span>
                    </div>
                  </div>

                  {/* Final Submit Button */}
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold text-sm h-14 shadow-manifesto-gold"
                  >
                    {submitting ? (
                      'Registrando Pedido...'
                    ) : paymentMethod === 'concierge_assisted' ? (
                      <>
                        <MessageCircle className="mr-2 h-5 w-5" />
                        Finalizar Pedido com Concierge
                      </>
                    ) : (
                      <>
                        <Check className="mr-2 h-5 w-5" />
                        Confirmar e Concluir Pedido
                      </>
                    )}
                  </Button>

                  {/* Guarantees Box */}
                  <div className="p-4 rounded-xl bg-tamboril-obsidian text-tamboril-cream border border-tamboril-gold/30 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-semibold text-tamboril-gold">
                      <ShieldCheck className="h-4 w-4" />
                      Garantia TamborilArt
                    </div>
                    <p className="text-[11px] text-tamboril-cream/70 leading-relaxed font-light">
                      Sua compra acompanha Certificado de Autenticidade assinado pelo artesão e seguro total de carga fracionada até a sua residência.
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

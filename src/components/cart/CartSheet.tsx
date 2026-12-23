import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Truck,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Tag,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import ProductImageFallback from '@/components/catalog/ProductImageFallback';
import { useCart } from '@/hooks/useCart';
import { useStoreManifest } from '@/hooks/useStoreManifest';
import { formatStoreCurrency } from '@/lib/productAdapter';
import { normalizeWeightKg } from '@/lib/shippingDimensions';
import { calculateShipping } from '@/services/shippingService';
import { ShippingQuote } from '@/types/cart';

export const CartSheet = () => {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    subtotal,
    appliedCoupon,
    couponDiscount,
    total,
    totalPix,
    shippingQuote,
    setShippingQuote,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const { manifest } = useStoreManifest();
  const navigate = useNavigate();

  const [cep, setCep] = useState('');
  const [calculatingFreight, setCalculatingFreight] = useState(false);
  const [freightError, setFreightError] = useState<string | null>(null);
  const [availableQuotes, setAvailableQuotes] = useState<ShippingQuote[]>([]);

  const [couponCode, setCouponCode] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  if (!isOpen) return null;

  const currency = manifest.currency || 'BRL';
  const locale = manifest.locale || 'pt-BR';

  const totalWeight = items.reduce(
    (sum, item) =>
      sum +
      normalizeWeightKg(item.dimensions || item.product.canonicalDimensions, item.product.weightKg || 1) *
        item.quantity,
    0,
  );

  const handleCalculateShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length !== 8) {
      setFreightError('Digite um CEP válido com 8 dígitos.');
      return;
    }

    setCalculatingFreight(true);
    setFreightError(null);
    try {
      const quotes = await calculateShipping(cleanCep, Math.max(0.1, totalWeight), {
        originZip: manifest.shipping_origin_zip,
        items,
      });
      setAvailableQuotes(quotes);
      if (quotes.length > 0) {
        const preserved = shippingQuote
          ? quotes.find((q) => q.serviceId === shippingQuote.serviceId)
          : undefined;
        setShippingQuote(preserved || quotes[0]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao calcular frete.';
      setFreightError(msg);
    } finally {
      setCalculatingFreight(false);
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidatingCoupon(true);
    setCouponError(null);
    const res = await applyCoupon(couponCode);
    setValidatingCoupon(false);
    if (!res.ok) {
      setCouponError(res.message);
    } else {
      setCouponCode('');
    }
  };

  const handleGoToCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-fade-in"
        onClick={closeCart}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <aside className="w-screen max-w-md bg-card border-l border-border/80 shadow-2xl flex flex-col justify-between animate-fade-in-up">
          <div className="p-6 border-b border-border/80 flex items-center justify-between bg-card">
            <div className="flex items-center space-x-2">
              <ShoppingBag className="h-5 w-5 text-tamboril-gold" />
              <h2 className="text-xl font-serif font-bold text-foreground">Sacola de Obras</h2>
              <Badge variant="outline" className="text-xs border-border/80">
                {items.length} {items.length === 1 ? 'item' : 'itens'}
              </Badge>
            </div>
            <button
              onClick={closeCart}
              className="text-muted-foreground hover:text-foreground p-1 rounded-lg transition-colors"
              title="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                <div className="w-16 h-16 rounded-full bg-tamboril-gold/15 text-tamboril-gold flex items-center justify-center">
                  <ShoppingBag className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-serif font-semibold text-foreground">Sua sacola está vazia</h3>
                <p className="text-xs text-muted-foreground max-w-xs">
                  Nenhuma peça foi adicionada ainda. Explore a coleção do ateliê Tamboril.
                </p>
                <Button
                  className="bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold"
                  onClick={() => {
                    closeCart();
                    navigate('/catalogo');
                  }}
                >
                  Ver coleção
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => {
                  const atMaxStock =
                    typeof item.maxStock === 'number' && item.maxStock >= 0 && item.quantity >= item.maxStock;
                  return (
                    <div
                      key={item.itemKey}
                      className="p-4 rounded-xl border border-border/80 bg-background flex gap-4 transition-all"
                    >
                      <Link
                        to={`/produto/${item.product.slug}`}
                        onClick={closeCart}
                        className="w-20 h-20 rounded-lg overflow-hidden bg-muted shrink-0 block border border-border/80"
                      >
                        {item.imageUrl || item.product.featuredImage ? (
                          <img
                            src={item.imageUrl || item.product.featuredImage}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ProductImageFallback compact name={item.product.name} className="w-full h-full" />
                        )}
                      </Link>

                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <Link
                              to={`/produto/${item.product.slug}`}
                              onClick={closeCart}
                              className="font-serif font-bold text-sm text-foreground hover:text-tamboril-gold transition-colors line-clamp-1"
                            >
                              {item.product.name}
                            </Link>
                            <button
                              onClick={() => removeItem(item.itemKey)}
                              className="text-muted-foreground hover:text-destructive p-1 transition-colors"
                              title="Remover da sacola"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <p className="text-[11px] text-muted-foreground">
                            {item.variantTitle ? `${item.variantTitle} • ` : ''}
                            {item.product.woodType}
                          </p>

                          {item.product.isUnique && (
                            <div className="inline-flex items-center gap-1 mt-1 text-[10px] text-tamboril-gold font-medium bg-tamboril-gold/10 px-2 py-0.5 rounded border border-tamboril-gold/20">
                              <Sparkles className="h-2.5 w-2.5" />
                              Exemplar Único
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          {item.product.isUnique ? (
                            <span className="text-[11px] text-muted-foreground italic">Qtd: 1 (Exclusivo)</span>
                          ) : (
                            <div className="flex items-center border border-border/80 rounded-md">
                              <button
                                onClick={() => updateQuantity(item.itemKey, item.quantity - 1)}
                                className="p-1 text-muted-foreground hover:text-foreground"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2 text-xs font-mono font-medium">{item.quantity}</span>
                              <button
                                disabled={atMaxStock}
                                onClick={() => updateQuantity(item.itemKey, item.quantity + 1)}
                                className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          )}

                          <span className="font-mono font-bold text-sm text-foreground">
                            {formatStoreCurrency(item.priceSnapshot * item.quantity, currency, locale)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Freight Calculator Box inside Cart */}
                <div className="p-4 rounded-xl bg-background border border-border/80 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span className="flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-tamboril-gold" />
                      {shippingQuote?.isSpecializedFurniture ? 'Frete Especializado' : 'Frete'}
                    </span>
                    {shippingQuote && (
                      <span className="text-tamboril-gold font-mono">
                        {shippingQuote.price === 0
                          ? 'Grátis'
                          : formatStoreCurrency(shippingQuote.price, currency, locale)}
                      </span>
                    )}
                  </div>

                  <form onSubmit={handleCalculateShipping} className="flex gap-2">
                    <Input
                      type="text"
                      maxLength={9}
                      placeholder="CEP de entrega"
                      value={cep}
                      onChange={(e) => setCep(e.target.value)}
                      className="text-xs h-8 font-mono bg-card border-border/80 focus:border-tamboril-gold"
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      disabled={calculatingFreight}
                      className="text-xs h-8 px-3 border border-border/80"
                    >
                      {calculatingFreight ? '...' : 'Calcular'}
                    </Button>
                  </form>

                  {freightError && <p className="text-[11px] text-destructive">{freightError}</p>}

                  {availableQuotes.length > 0 ? (
                    <div className="space-y-1.5">
                      {availableQuotes.map((q) => {
                        const selected = shippingQuote?.serviceId === q.serviceId;
                        return (
                          <button
                            key={q.serviceId}
                            type="button"
                            onClick={() => setShippingQuote(q)}
                            className={`w-full text-left p-2.5 rounded-lg border text-[11px] transition-colors ${
                              selected
                                ? 'border-tamboril-gold bg-tamboril-gold/10'
                                : 'border-border/80 bg-card hover:border-tamboril-gold/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 font-semibold text-foreground">
                              <span className="truncate">
                                {q.serviceId === 'pickup_at_atelier'
                                  ? 'Retirada no Ateliê (Iporá, GO)'
                                  : q.carrierName}
                              </span>
                              <span className="font-mono text-tamboril-gold shrink-0">
                                {q.price === 0 ? 'Grátis' : formatStoreCurrency(q.price, currency, locale)}
                              </span>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {q.serviceName} • {q.estimatedDaysMin} a {q.estimatedDaysMax} dias úteis
                              {q.isSpecializedFurniture ? ' (com seguro total)' : ''}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    shippingQuote && (
                      <p className="text-[11px] text-muted-foreground">
                        {shippingQuote.carrierName} ({shippingQuote.estimatedDaysMin} a{' '}
                        {shippingQuote.estimatedDaysMax} dias úteis
                        {shippingQuote.isSpecializedFurniture ? ' com seguro total' : ''}).
                      </p>
                    )
                  )}
                </div>

                {/* Coupon Box (Bloco B) */}
                <div className="p-4 rounded-xl bg-background border border-border/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span className="flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5 text-tamboril-gold" />
                      Cupom Promocional
                    </span>
                    {appliedCoupon && (
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-[11px] text-destructive hover:underline"
                      >
                        Remover ({appliedCoupon.code})
                      </button>
                    )}
                  </div>

                  {!appliedCoupon && (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <Input
                        type="text"
                        placeholder="Código do cupom"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        className="text-xs h-8 font-mono uppercase bg-card border-border/80 focus:border-tamboril-gold"
                      />
                      <Button
                        type="submit"
                        variant="secondary"
                        size="sm"
                        disabled={validatingCoupon || !couponCode.trim()}
                        className="text-xs h-8 px-3 border border-border/80"
                      >
                        {validatingCoupon ? '...' : 'Aplicar'}
                      </Button>
                    </form>
                  )}

                  {couponError && <p className="text-[11px] text-destructive">{couponError}</p>}
                  {appliedCoupon && (
                    <p className="text-[11px] text-emerald-400 font-mono">
                      Desconto {appliedCoupon.code}: - {formatStoreCurrency(couponDiscount, currency, locale)}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {items.length > 0 && (
            <div className="p-6 border-t border-border/80 bg-card space-y-4 shadow-lg">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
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
                      ? shippingQuote.price === 0
                        ? 'Grátis'
                        : formatStoreCurrency(shippingQuote.price, currency, locale)
                      : 'A calcular'}
                  </span>
                </div>
                <div className="flex justify-between text-emerald-400 font-medium">
                  <span>À vista no PIX com desconto</span>
                  <span className="font-mono font-bold">{formatStoreCurrency(totalPix, currency, locale)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-foreground pt-2 border-t border-border/80">
                  <span>Total</span>
                  <span className="font-mono text-lg text-foreground">
                    {formatStoreCurrency(total, currency, locale)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold text-sm h-12 shadow-manifesto-gold"
                  onClick={handleGoToCheckout}
                >
                  Finalizar Pedido
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>

                <p className="text-[10px] text-center text-muted-foreground flex items-center justify-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-tamboril-gold" />
                  Embalagem cuidadosa e atendimento direto com o ateliê.
                </p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default CartSheet;

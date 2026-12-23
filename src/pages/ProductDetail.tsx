import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Truck,
  MessageCircle,
  ShoppingBag,
  Check,
  ChevronRight,
  Sparkles,
  Award,
  ArrowLeft,
  RotateCcw,
  TreePine,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import ProductCard from '@/components/catalog/ProductCard';
import ProductMediaGallery from '@/components/catalog/ProductMediaGallery';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { getProductBySlug, getProducts } from '@/services/productService';
import { calculateShipping } from '@/services/shippingService';
import { formatStoreCurrency } from '@/lib/productAdapter';
import {
  computeCubedWeightKg,
  formatWeightDisplay,
  isHeavyFurnitureDimensions,
  normalizeDimensionsCm,
  normalizeWeightKg,
} from '@/lib/shippingDimensions';
import { useStoreManifest } from '@/hooks/useStoreManifest';
import { EncriptaProductVariant } from '@/types/encripta';
import { Product } from '@/types/product';
import { CartItem, ShippingQuote } from '@/types/cart';
import { useCart } from '@/hooks/useCart';
import { buildWhatsAppUrl } from '@/lib/utils';

export const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();
  const { manifest } = useStoreManifest();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const [cep, setCep] = useState('');
  const [calculatingFreight, setCalculatingFreight] = useState(false);
  const [shippingQuotes, setShippingQuotes] = useState<ShippingQuote[]>([]);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    setShippingQuotes([]);
    setShippingError(null);
    setSelectedOptions({});

    if (slug) {
      getProductBySlug(slug)
        .then((found) => {
          if (found) {
            setProduct(found);
            if (found.hasVariants && found.variants && found.variants.length > 0) {
              const defVariant = found.variants.find((v) => v.is_default) || found.variants[0];
              setSelectedOptions({ ...(defVariant.option_values || {}) });
            }
            getProducts({ category: found.category, limit: 6 })
              .then((list) => {
                const filtered = list.filter((p) => p.id !== found.id).slice(0, 3);
                setRelatedProducts(filtered);
              })
              .catch(console.error);
          } else {
            setProduct(null);
          }
        })
        .catch((err) => {
          console.error('Erro ao carregar produto:', err);
          setProduct(null);
        })
        .finally(() => setLoading(false));
    }
  }, [slug]);

  const selectedVariant = useMemo<EncriptaProductVariant | null>(() => {
    if (!product?.hasVariants || !product.variants?.length) return null;
    const match = product.variants.find((v) =>
      Object.entries(selectedOptions).every(
        ([optName, optVal]) => v.option_values?.[optName] === optVal,
      ),
    );
    return match || product.variants.find((v) => v.is_default) || product.variants[0] || null;
  }, [product, selectedOptions]);

  const activePrice = selectedVariant ? Number(selectedVariant.price) : Number(product?.price ?? 0);
  const activeCompareAt = selectedVariant
    ? selectedVariant.compare_at_price ?? null
    : product?.compareAtPrice ?? product?.originalPrice ?? null;
  const hasCompareAt = typeof activeCompareAt === 'number' && activeCompareAt > activePrice;

  const activeInStock = selectedVariant
    ? selectedVariant.in_stock
    : product
      ? product.inStock !== false && product.availability !== 'sold'
      : false;
  const activeStockQty = selectedVariant ? selectedVariant.stock_qty : product?.stockQty ?? null;
  const activeSku = selectedVariant?.sku || product?.sku || '';
  const activeGtin = selectedVariant?.gtin || product?.gtin || null;
  const activeDimensions = selectedVariant?.dimensions || product?.canonicalDimensions || null;
  const activeWeightKg = normalizeWeightKg(activeDimensions, product?.weightKg || 1);
  const activeDimsCm = normalizeDimensionsCm(activeDimensions);
  const isHeavyPiece = isHeavyFurnitureDimensions(
    activeWeightKg,
    computeCubedWeightKg(activeDimensions),
    activeDimsCm.maxDimCm,
  );

  const currency = product?.currency || manifest.currency || 'BRL';
  const locale = manifest.locale || 'pt-BR';

  // Schema.org JSON-LD & Meta SEO
  useEffect(() => {
    if (!product) return;

    document.title = `${product.name} | Tamboril`;

    const scriptId = 'tamboril-product-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }

    const imagesList = [
      ...(selectedVariant?.image_url ? [selectedVariant.image_url] : []),
      ...product.images,
    ].filter(Boolean);

    const uniqueImages = Array.from(new Set(imagesList));

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: selectedVariant ? `${product.name} — ${selectedVariant.title}` : product.name,
      description: product.description,
      sku: activeSku || undefined,
      gtin: activeGtin || undefined,
      brand: {
        '@type': 'Brand',
        name: product.brand || 'Tamboril',
      },
      ...(uniqueImages.length > 0 ? { image: uniqueImages } : {}),
      offers: {
        '@type': 'Offer',
        url: window.location.href,
        priceCurrency: currency,
        price: activePrice,
        availability: activeInStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      },
    };

    scriptEl.textContent = JSON.stringify(jsonLd);

    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [product, selectedVariant, activeSku, activeGtin, activePrice, activeInStock, currency]);

  const handleSelectOption = (optionName: string, value: string) => {
    setSelectedOptions((prev) => ({ ...prev, [optionName]: value }));
  };

  const isOptionValueInStock = (optionName: string, value: string): boolean => {
    if (!product?.variants?.length) return true;
    return product.variants.some((v) => v.option_values?.[optionName] === value && v.in_stock);
  };

  const handleCalculateShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length !== 8) {
      setShippingError('Digite um CEP válido com 8 dígitos.');
      return;
    }

    setCalculatingFreight(true);
    setShippingError(null);
    try {
      const pdpItem: CartItem = {
        itemKey: `${product.id}::${selectedVariant?.variant_id || 'default'}`,
        product,
        variantId: selectedVariant?.variant_id || null,
        variantTitle: selectedVariant?.title || null,
        sku: activeSku,
        imageUrl: selectedVariant?.image_url || product.featuredImage,
        maxStock: activeStockQty,
        dimensions: activeDimensions || undefined,
        quantity: 1,
        priceSnapshot: activePrice,
      };
      const quotes = await calculateShipping(cleanCep, Math.max(0.1, activeWeightKg), {
        originZip: manifest.shipping_origin_zip,
        dimensions: activeDimensions || undefined,
        items: [pdpItem],
      });
      setShippingQuotes(quotes);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao calcular frete para o CEP informado.';
      setShippingError(msg);
    } finally {
      setCalculatingFreight(false);
    }
  };

  const handleAddToCart = () => {
    if (!product || !activeInStock) return;
    const added = addItem(product, 1, selectedVariant);
    if (added) {
      setAddedToCart(true);
      setTimeout(() => setAddedToCart(false), 3000);
    } else {
      alert(
        product.isUnique
          ? 'Esta é uma obra autoral de exemplar único e já está adicionada à sua sacola.'
          : 'Quantidade máxima disponível em estoque já atingida na sua sacola.',
      );
    }
  };

  const handleAtelierWhatsApp = () => {
    if (!product) return;
    const variantSuffix = selectedVariant ? ` — Opção: ${selectedVariant.title}` : '';
    const refCode = activeSku || product.serialNumber || product.id;
    const msg = `Olá! Tenho interesse na peça "${product.name}${variantSuffix}" (${refCode}). Gostaria de mais detalhes com o ateliê.`;
    window.open(buildWhatsAppUrl(msg), '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 w-full animate-pulse space-y-8">
          <div className="h-6 bg-muted rounded w-1/4" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="h-[500px] bg-muted rounded-2xl" />
            <div className="space-y-6">
              <div className="h-10 bg-muted rounded w-3/4" />
              <div className="h-6 bg-muted rounded w-1/3" />
              <div className="h-24 bg-muted rounded w-full" />
              <div className="h-12 bg-muted rounded w-full" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-32 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-tamboril-gold/15 text-tamboril-gold flex items-center justify-center mx-auto">
            <RotateCcw className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Peça não encontrada</h1>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            A peça solicitada não está disponível no momento ou o endereço está incorreto.
          </p>
          <Button asChild className="bg-tamboril-gold text-tamboril-obsidian font-semibold">
            <Link to="/catalogo">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retornar ao Catálogo
            </Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const pixPrice = product.pixDiscountPercent
    ? activePrice * (1 - product.pixDiscountPercent / 100)
    : activePrice;

  const displayDims = {
    length: activeDimensions?.depth ?? product.dimensions.length,
    width: activeDimensions?.width ?? product.dimensions.width,
    height: activeDimensions?.height ?? product.dimensions.height,
    unit: activeDimensions?.dimension_unit || 'cm',
  };
  const weightLabel = formatWeightDisplay(
    activeDimensions,
    product.source !== 'encripta' ? product.weightKg : undefined,
    locale,
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-24">
        <div className="border-b border-border bg-background py-4 mb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center space-x-2 text-xs text-muted-foreground overflow-x-auto whitespace-nowrap">
              <Link to="/" className="hover:text-tamboril-gold transition-colors">
                Início
              </Link>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <Link to="/catalogo" className="hover:text-tamboril-gold transition-colors">
                Catálogo de Obras
              </Link>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <Link
                to={`/catalogo?categoria=${product.category}`}
                className="hover:text-tamboril-gold transition-colors capitalize"
              >
                {product.categoryObj?.name || product.category}
              </Link>
              {product.subcategoryObj && (
                <>
                  <ChevronRight className="h-3 w-3 shrink-0" />
                  <Link
                    to={`/catalogo?categoria=${product.category}&subcategoria=${product.subcategoryObj.slug}`}
                    className="hover:text-tamboril-gold transition-colors capitalize"
                  >
                    {product.subcategoryObj.name}
                  </Link>
                </>
              )}
              <ChevronRight className="h-3 w-3 shrink-0" />
              <span className="text-foreground font-medium truncate max-w-xs">{product.name}</span>
            </nav>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            {/* Left: Gallery & Media + Storytelling */}
            <div className="lg:col-span-7 space-y-4">
              <ProductMediaGallery
                productName={product.name}
                featuredImage={product.featuredImage}
                images={product.images}
                media={product.media}
                overrideImageUrl={selectedVariant?.image_url}
                badges={
                  <>
                    {product.isUnique && (
                      <Badge className="bg-tamboril-obsidian/95 text-tamboril-gold border border-tamboril-gold/40 text-xs px-3 py-1">
                        Peça Única Numerada
                      </Badge>
                    )}
                    {activeInStock ? (
                      <Badge variant="outline" className="bg-emerald-950/80 text-emerald-400 border-emerald-800 text-xs">
                        {typeof activeStockQty === 'number' && !product.isUnique
                          ? `Em estoque (${activeStockQty} un.)`
                          : 'Pronta Entrega'}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-red-950/85 text-red-200 border-red-800 text-xs">
                        Indisponível / Esgotado
                      </Badge>
                    )}
                  </>
                }
                serialBadge={
                  (product.serialNumber || activeSku) && (
                    <div className="absolute bottom-4 right-4 px-3 py-1 rounded bg-black/80 backdrop-blur-md text-xs font-mono text-tamboril-cream/90 border border-border/80">
                      {product.serialNumber ? `Série: ${product.serialNumber}` : `SKU: ${activeSku}`}
                    </div>
                  )
                }
              />

              {product.source !== 'encripta' && (
                <div className="mt-8 p-6 rounded-2xl bg-tamboril-obsidian text-tamboril-cream border border-tamboril-gold/30 shadow-manifesto-gold space-y-4">
                  <div className="flex items-center gap-2 text-tamboril-gold text-xs font-semibold uppercase tracking-wider">
                    <Award className="h-4 w-4" />
                    Selo de Propósito e Autenticidade
                  </div>
                  <blockquote className="font-serif italic text-base sm:text-lg text-tamboril-cream/90 border-l-2 border-tamboril-gold pl-4">
                    &ldquo;Cada peça que criamos carrega um pouco desse propósito: transformar desafios em algo belo e duradouro.&rdquo;
                  </blockquote>
                  <p className="text-xs text-tamboril-cream/70 font-sans leading-relaxed font-light">
                    {product.storytelling}
                  </p>
                  <div className="pt-2 flex items-center justify-between text-[11px] text-tamboril-cream/60 border-t border-border/60">
                    <span>Ateliê Tamboril · Iporá — GO</span>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Commercial Info, Variant Selector & Checkout Mode Actions */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                {(product.woodType || product.woodOrigin) && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-tamboril-gold uppercase tracking-wider">
                    <TreePine className="h-3.5 w-3.5" />
                    {[product.woodType, product.woodOrigin].filter(Boolean).join(' • ')}
                  </div>
                )}
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground leading-tight">
                  {product.name}
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
              </div>

              {/* Price & Variants Box */}
              <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-manifesto-gold space-y-5">
                <div>
                  {hasCompareAt && (
                    <p className="text-xs text-muted-foreground line-through font-mono mb-0.5">
                      De {formatStoreCurrency(activeCompareAt, currency, locale)}
                    </p>
                  )}
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
                      {formatStoreCurrency(pixPrice, currency, locale)}
                    </span>
                    {product.pixDiscountPercent && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                        {product.pixDiscountPercent}% OFF no PIX
                      </span>
                    )}
                  </div>
                  {product.installmentPrice && activePrice > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      ou <strong>{formatStoreCurrency(activePrice, currency, locale)}</strong> em até{' '}
                      {product.installmentPrice.installments}x de{' '}
                      <strong>
                        {formatStoreCurrency(activePrice / product.installmentPrice.installments, currency, locale)}
                      </strong>{' '}
                      sem juros no cartão
                    </p>
                  )}
                </div>

                {/* Grade & Variações — Bloco A */}
                {product.hasVariants && product.options && product.options.length > 0 && (
                  <div className="space-y-4 pt-3 border-t border-border/60">
                    {product.options.map((opt) => (
                      <div key={opt.id} className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-foreground">{opt.name}</span>
                          <span className="text-tamboril-gold font-mono">
                            {selectedOptions[opt.name] || ''}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {opt.values.map((val) => {
                            const isSelected = selectedOptions[opt.name] === val;
                            const available = isOptionValueInStock(opt.name, val);
                            return (
                              <button
                                key={val}
                                type="button"
                                onClick={() => handleSelectOption(opt.name, val)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                                  isSelected
                                    ? 'border-tamboril-gold bg-tamboril-gold/20 text-tamboril-gold font-bold'
                                    : available
                                      ? 'border-border/80 bg-background text-foreground hover:border-tamboril-gold/50'
                                      : 'border-border/40 bg-background/40 text-muted-foreground line-through opacity-60'
                                }`}
                              >
                                {val}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {product.isUnique && (
                  <div className="p-3 rounded-xl bg-tamboril-gold/10 border border-tamboril-gold/30 text-xs text-foreground space-y-1">
                    <div className="font-semibold text-tamboril-gold flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      Obra Autoral de Exemplar Único
                    </div>
                    <p className="text-muted-foreground font-light">
                      Esta peça possui registro exclusivo no catálogo. Não existem duas peças iguais no mundo.
                    </p>
                  </div>
                )}

                {/* CTAs respeitando ENCRIPTA_CHECKOUT_MODE */}
                <div className="space-y-3 pt-2">
                  {manifest.checkout_mode === 'native_checkout' && (
                    <Button
                      size="lg"
                      disabled={!activeInStock}
                      className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold shadow-manifesto-gold text-base h-13"
                      onClick={handleAddToCart}
                    >
                      {!activeInStock ? (
                        'Peça Esgotada / Indisponível'
                      ) : addedToCart ? (
                        <>
                          <Check className="mr-2 h-5 w-5" />
                          Adicionado à Sacola!
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="mr-2 h-5 w-5" />
                          Adicionar à Sacola
                        </>
                      )}
                    </Button>
                  )}

                  {manifest.checkout_mode === 'catalog_only' && (
                    <div className="p-3 rounded-xl bg-background border border-border/80 text-xs text-muted-foreground text-center">
                      Consulte o ateliê pelo WhatsApp para confirmar disponibilidade e detalhes desta peça.
                    </div>
                  )}

                  <Button
                    variant={manifest.checkout_mode === 'whatsapp_quote' ? 'default' : 'outline'}
                    size="lg"
                    className={
                      manifest.checkout_mode === 'whatsapp_quote'
                        ? 'w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold h-12'
                        : 'w-full border-tamboril-gold/40 hover:border-tamboril-gold text-foreground hover:text-tamboril-gold font-semibold h-12'
                    }
                    onClick={handleAtelierWhatsApp}
                  >
                    <MessageCircle className="mr-2 h-5 w-5" />
                    {manifest.checkout_mode === 'whatsapp_quote'
                      ? 'Consultar peça no WhatsApp'
                      : 'Falar com o ateliê (WhatsApp)'}
                  </Button>
                </div>
              </div>

              {/* Freight Calculator */}
              <div className="p-6 rounded-2xl bg-card border border-border/80 space-y-4">
                <div className="flex items-center gap-2 font-serif font-bold text-foreground text-sm">
                  <Truck className="h-4 w-4 text-tamboril-gold" />
                  {isHeavyPiece
                    ? 'Simular Frete Especializado de Móveis'
                    : 'Simular Frete e Prazo de Entrega'}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed font-light">
                  {isHeavyPiece
                    ? 'Carga pesada embalada em gradil de madeira maciça sob medida e seguro total de transporte.'
                    : 'Informe seu CEP para consultar opções de entrega e retirada gratuita no ateliê.'}
                </p>

                <form onSubmit={handleCalculateShipping} className="flex gap-2">
                  <Input
                    type="text"
                    maxLength={9}
                    placeholder="00000-000"
                    value={cep}
                    onChange={(e) => setCep(e.target.value)}
                    className="text-xs h-10 font-mono bg-background border-border/80 focus:border-tamboril-gold"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={calculatingFreight}
                    className="shrink-0 text-xs px-4 border border-border/80"
                  >
                    {calculatingFreight ? 'Calculando...' : 'Calcular'}
                  </Button>
                </form>

                {shippingError && <p className="text-xs text-destructive">{shippingError}</p>}

                {shippingQuotes.length > 0 && (
                  <div className="space-y-2 animate-fade-in-up">
                    {shippingQuotes.map((quote) => (
                      <div
                        key={quote.serviceId}
                        className="p-3 rounded-xl bg-background border border-border/80 text-xs space-y-1.5"
                      >
                        <div className="flex justify-between gap-2 font-semibold">
                          <span className="text-foreground">
                            {quote.serviceId === 'pickup_at_atelier'
                              ? 'Retirada no Ateliê (Iporá, GO)'
                              : quote.carrierName}
                          </span>
                          <span className="text-tamboril-gold font-mono shrink-0">
                            {quote.price === 0
                              ? 'Grátis'
                              : formatStoreCurrency(quote.price, currency, locale)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 text-muted-foreground text-[11px] flex-wrap">
                          <span>
                            {quote.serviceName} • Prazo estimado: {quote.estimatedDaysMin} a{' '}
                            {quote.estimatedDaysMax} dias úteis
                          </span>
                          {quote.isSpecializedFurniture && (
                            <span className="text-tamboril-gold font-medium">Gradil + Seguro Total</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Technical Specifications Table */}
              <div className="border border-border/80 rounded-2xl p-6 bg-card space-y-4">
                <h3 className="font-serif font-bold text-foreground text-base">Ficha Técnica da Obra</h3>
                <dl className="divide-y divide-border/60 text-xs">
                  {activeSku && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">SKU / Referência</dt>
                      <dd className="font-mono font-medium text-foreground text-right">{activeSku}</dd>
                    </div>
                  )}
                  {activeGtin && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">GTIN / EAN</dt>
                      <dd className="font-mono font-medium text-foreground text-right">{activeGtin}</dd>
                    </div>
                  )}
                  {product.brand && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Marca / Ateliê</dt>
                      <dd className="font-medium text-foreground text-right">{product.brand}</dd>
                    </div>
                  )}
                  {product.woodType && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Espécie / Material</dt>
                      <dd className="font-medium text-foreground text-right">{product.woodType}</dd>
                    </div>
                  )}
                  {product.woodOrigin && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Procedência</dt>
                      <dd className="font-medium text-foreground text-right">{product.woodOrigin}</dd>
                    </div>
                  )}
                  {(displayDims.length > 0 || displayDims.width > 0 || displayDims.height > 0) && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Dimensões (C × L × A)</dt>
                      <dd className="font-medium text-foreground text-right font-mono">
                        {displayDims.length} × {displayDims.width} × {displayDims.height} {displayDims.unit.toLowerCase()}
                      </dd>
                    </div>
                  )}
                  {product.dimensions.topThickness && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Espessura do Tampo</dt>
                      <dd className="font-medium text-foreground text-right font-mono">
                        {product.dimensions.topThickness} cm
                      </dd>
                    </div>
                  )}
                  {weightLabel && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Peso Estimado</dt>
                      <dd className="font-medium text-foreground text-right font-mono">
                        {weightLabel}
                      </dd>
                    </div>
                  )}
                  {product.finish && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Acabamento</dt>
                      <dd className="font-medium text-foreground text-right max-w-xs">{product.finish}</dd>
                    </div>
                  )}
                  {product.attributes?.map((attr) => (
                    <div key={`${attr.id}-${attr.value_name}`} className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground capitalize">{attr.name || attr.id}</dt>
                      <dd className="font-medium text-foreground text-right">{attr.value_name}</dd>
                    </div>
                  ))}
                  {product.hasCertificate && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Observação</dt>
                      <dd className="font-medium text-foreground text-right">Confirmar com o ateliê</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          </div>

          {relatedProducts.length > 0 && (
            <div className="mt-24 pt-16 border-t border-border">
              <div className="flex justify-between items-end mb-10">
                <div>
                  <span className="text-xs uppercase tracking-widest text-tamboril-gold font-semibold">
                    Coleção
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-serif font-bold text-foreground mt-1">
                    Outras peças do catálogo
                  </h2>
                </div>
                <Link to="/catalogo" className="text-xs font-semibold text-tamboril-gold hover:underline">
                  Ver catálogo
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedProducts.map((rel) => (
                  <ProductCard key={rel.id} product={rel} />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
};

export default ProductDetail;

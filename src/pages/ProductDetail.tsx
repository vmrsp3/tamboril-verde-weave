import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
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
  Maximize2
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import ProductCard from '@/components/catalog/ProductCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { getProductBySlug, getProducts } from '@/services/productService';
import { calculateShipping } from '@/services/shippingService';
import { Product } from '@/types/product';
import { ShippingQuote } from '@/types/cart';
import { useCart } from '@/hooks/useCart';

export const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Estado do frete
  const [cep, setCep] = useState('');
  const [calculatingFreight, setCalculatingFreight] = useState(false);
  const [shippingQuote, setShippingQuote] = useState<ShippingQuote | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);

  // Estado de adição ao carrinho
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    setShippingQuote(null);
    setShippingError(null);
    setActiveImageIndex(0);

    if (slug) {
      getProductBySlug(slug)
        .then((found) => {
          if (found) {
            setProduct(found);
            // Buscar produtos relacionados
            getProducts({ category: found.category })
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

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
      const quotes = await calculateShipping(cleanCep, product.weightKg);
      if (quotes.length > 0) {
        setShippingQuote(quotes[0]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao calcular frete para o CEP informado.';
      setShippingError(msg);
    } finally {
      setCalculatingFreight(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    const added = addItem(product);
    if (added) {
      setAddedToCart(true);
      setTimeout(() => setAddedToCart(false), 3000);
    } else {
      alert('Esta é uma obra autoral de exemplar único e já está adicionada à sua sacola.');
    }
  };

  const handleConciergeWhatsApp = () => {
    if (!product) return;
    const msg = `Olá! Tenho interesse na obra "${product.name}" (${product.serialNumber || product.sku}). Gostaria de mais detalhes sobre transporte, autenticidade e aquisição.`;
    window.open(`https://api.whatsapp.com/send/?phone=5564984128963&text=${encodeURIComponent(msg)}&type=phone_number&app_absent=0`, '_blank');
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
          <h1 className="text-3xl font-serif font-bold text-foreground">Obra não encontrada</h1>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            A peça solicitada pode ter sido adquirida por outro colecionador ou o endereço está incorreto.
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
    ? product.price * (1 - product.pixDiscountPercent / 100)
    : product.price;

  const currentImage = product.images[activeImageIndex] || product.featuredImage;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-24">
        {/* Breadcrumb Navigation */}
        <div className="border-b border-border bg-background py-4 mb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center space-x-2 text-xs text-muted-foreground overflow-x-auto whitespace-nowrap">
              <Link to="/" className="hover:text-tamboril-gold transition-colors">Início</Link>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <Link to="/catalogo" className="hover:text-tamboril-gold transition-colors">Catálogo de Obras</Link>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <Link to={`/catalogo?categoria=${product.category}`} className="hover:text-tamboril-gold transition-colors capitalize">
                {product.category}
              </Link>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <span className="text-foreground font-medium truncate max-w-xs">{product.name}</span>
            </nav>
          </div>
        </div>

        {/* Product Details Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            
            {/* Left: Gallery Column */}
            <div className="lg:col-span-7 space-y-4">
              {/* Main Active Image Display */}
              <div className="relative rounded-2xl overflow-hidden border border-border/80 bg-card shadow-lg aspect-4/3 sm:aspect-16/10">
                <img
                  src={currentImage}
                  alt={product.name}
                  className="w-full h-full object-cover transition-all duration-500"
                />

                {/* Overlaid Badges */}
                <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10">
                  {product.isUnique && (
                    <Badge className="bg-tamboril-obsidian/95 text-tamboril-gold border border-tamboril-gold/40 text-xs px-3 py-1">
                      Peça Única Numerada
                    </Badge>
                  )}
                  {product.availability === 'in_stock' ? (
                    <Badge variant="outline" className="bg-emerald-950/80 text-emerald-400 border-emerald-800 text-xs">
                      Pronta Entrega
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-amber-950/80 text-amber-300 border-amber-800 text-xs">
                      Sob Encomenda ({product.leadTimeDays || 30} dias)
                    </Badge>
                  )}
                </div>

                {product.serialNumber && (
                  <div className="absolute bottom-4 right-4 px-3 py-1 rounded bg-black/80 backdrop-blur-md text-xs font-mono text-tamboril-cream/90 border border-border/80">
                    Série: {product.serialNumber}
                  </div>
                )}
              </div>

              {/* Thumbnails Strip */}
              {product.images.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                        activeImageIndex === idx
                          ? 'border-tamboril-gold shadow-manifesto-gold scale-95'
                          : 'border-border/80 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`Ângulo ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Founder Storytelling Quote */}
              <div className="mt-8 p-6 rounded-2xl bg-tamboril-obsidian text-tamboril-cream border border-tamboril-gold/30 shadow-manifesto-gold space-y-4">
                <div className="flex items-center gap-2 text-tamboril-gold text-xs font-semibold uppercase tracking-wider">
                  <Award className="h-4 w-4" />
                  Selo de Propósito e Autenticidade
                </div>
                <blockquote className="font-serif italic text-base sm:text-lg text-tamboril-cream/90 border-l-2 border-tamboril-gold pl-4">
                  "Cada peça que criamos carrega um pouco desse propósito: transformar desafios em algo belo e duradouro."
                </blockquote>
                <p className="text-xs text-tamboril-cream/70 font-sans leading-relaxed font-light">
                  {product.storytelling}
                </p>
                <div className="pt-2 flex items-center justify-between text-[11px] text-tamboril-cream/60 border-t border-border/60">
                  <span>Ateliê TamborilArt • Iporá-GO</span>
                  <span className="text-tamboril-gold font-medium">Certificado Físico Incluso</span>
                </div>
              </div>
            </div>

            {/* Right: Commercial Information & Acquisition Box */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-tamboril-gold uppercase tracking-wider">
                  <TreePine className="h-3.5 w-3.5" />
                  {product.woodType} • {product.woodOrigin}
                </div>
                <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground leading-tight">
                  {product.name}
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Price Panel */}
              <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-manifesto-gold space-y-4">
                <div>
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
                      {formatCurrency(pixPrice)}
                    </span>
                    {product.pixDiscountPercent && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                        {product.pixDiscountPercent}% OFF no PIX
                      </span>
                    )}
                  </div>
                  {product.originalPrice && (
                    <p className="text-xs text-muted-foreground line-through mt-0.5">
                      De {formatCurrency(product.originalPrice)}
                    </p>
                  )}
                  {product.installmentPrice && (
                    <p className="text-xs text-muted-foreground mt-1">
                      ou <strong>{formatCurrency(product.price)}</strong> em até {product.installmentPrice.installments}x de{' '}
                      <strong>{formatCurrency(product.installmentPrice.amount)}</strong> sem juros no cartão
                    </p>
                  )}
                </div>

                {/* Exclusivity Notice */}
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

                {/* Acquisition Actions */}
                <div className="space-y-3 pt-2">
                  <Button
                    size="lg"
                    className="w-full bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-bold shadow-manifesto-gold text-base h-13"
                    onClick={handleAddToCart}
                  >
                    {addedToCart ? (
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

                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full border-tamboril-gold/40 hover:border-tamboril-gold text-foreground hover:text-tamboril-gold font-semibold h-12"
                    onClick={handleConciergeWhatsApp}
                  >
                    <MessageCircle className="mr-2 h-5 w-5 text-tamboril-gold" />
                    Atendimento Concierge VIP (WhatsApp)
                  </Button>
                </div>
              </div>

              {/* Specialized Freight Calculator */}
              <div className="p-6 rounded-2xl bg-card border border-border/80 space-y-4">
                <div className="flex items-center gap-2 font-serif font-bold text-foreground text-sm">
                  <Truck className="h-4 w-4 text-tamboril-gold" />
                  Simular Frete Especializado de Móveis
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed font-light">
                  Carga pesada embalada em gradil de madeira maciça sob medida e seguro total de transporte.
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

                {shippingError && (
                  <p className="text-xs text-destructive">{shippingError}</p>
                )}

                {shippingQuote && (
                  <div className="p-3 rounded-xl bg-background border border-border/80 text-xs space-y-1.5 animate-fade-in-up">
                    <div className="flex justify-between font-semibold">
                      <span className="text-foreground">{shippingQuote.carrierName}</span>
                      <span className="text-tamboril-gold font-mono">{formatCurrency(shippingQuote.price)}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground text-[11px]">
                      <span>Prazo estimado: {shippingQuote.estimatedDaysMin} a {shippingQuote.estimatedDaysMax} dias úteis</span>
                      <span>Gradil + Seguro Total</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Technical Specifications Table */}
              <div className="border border-border/80 rounded-2xl p-6 bg-card space-y-4">
                <h3 className="font-serif font-bold text-foreground text-base">
                  Ficha Técnica da Obra
                </h3>
                <dl className="divide-y divide-border/60 text-xs">
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-muted-foreground">Espécie da Madeira</dt>
                    <dd className="font-medium text-foreground text-right">{product.woodType}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-muted-foreground">Procedência</dt>
                    <dd className="font-medium text-foreground text-right">{product.woodOrigin}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-muted-foreground">Dimensões (C × L × A)</dt>
                    <dd className="font-medium text-foreground text-right font-mono">
                      {product.dimensions.length} × {product.dimensions.width} × {product.dimensions.height} cm
                    </dd>
                  </div>
                  {product.dimensions.topThickness && (
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-muted-foreground">Espessura do Tampo</dt>
                      <dd className="font-medium text-foreground text-right font-mono">
                        {product.dimensions.topThickness} cm
                      </dd>
                    </div>
                  )}
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-muted-foreground">Peso Estimado</dt>
                    <dd className="font-medium text-foreground text-right font-mono">
                      {product.weightKg} kg
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-muted-foreground">Acabamento</dt>
                    <dd className="font-medium text-foreground text-right max-w-xs">{product.finish}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <dt className="text-muted-foreground">Certificação</dt>
                    <dd className="font-medium text-emerald-400 text-right">
                      {product.hasCertificate ? 'Certificado Físico Numerado' : 'Sob Consulta'}
                    </dd>
                  </div>
                </dl>
              </div>

            </div>
          </div>

          {/* Related Products Section */}
          {relatedProducts.length > 0 && (
            <div className="mt-24 pt-16 border-t border-border">
              <div className="flex justify-between items-end mb-10">
                <div>
                  <span className="text-xs uppercase tracking-widest text-tamboril-gold font-semibold">
                    Curadoria Complementar
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-serif font-bold text-foreground mt-1">
                    Outras Obras em Madeira Maciça
                  </h2>
                </div>
                <Link
                  to="/catalogo"
                  className="text-xs font-semibold text-tamboril-gold hover:underline"
                >
                  Ver todo o acervo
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

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ProductImageFallback from '@/components/catalog/ProductImageFallback';
import { getFeaturedProducts } from '@/services/productService';
import { formatStoreCurrency } from '@/lib/productAdapter';
import { useStoreManifest } from '@/hooks/useStoreManifest';
import { Product } from '@/types/product';
import { buildWhatsAppUrl } from '@/lib/utils';

export const FeaturedProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { manifest } = useStoreManifest();

  useEffect(() => {
    getFeaturedProducts()
      .then((data) => setProducts(data))
      .catch((err) => console.error('Erro ao carregar destaques:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="destaques" className="py-20 sm:py-24 bg-background border-b border-border/40 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 pb-6 border-b border-border/40">
          <div className="max-w-2xl">
            <span className="text-[11px] uppercase tracking-[0.26em] text-tamboril-gold font-mono font-medium block mb-2">
              Catálogo Tamboril · Série pequena
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-medium text-foreground tracking-tight">
              Peças em destaque
            </h2>
            <p className="text-muted-foreground/95 mt-3 text-sm sm:text-base font-light leading-relaxed">
              Objetos de parede, mesa e luz produzidos no ateliê em Iporá, com desenho orgânico e acabamento cuidadoso para compor a casa.
            </p>
          </div>
          <Link
            to="/catalogo"
            className="mt-6 md:mt-0 inline-flex items-center text-xs uppercase tracking-[0.18em] font-mono text-tamboril-gold hover:text-tamboril-gold-light transition-colors group shrink-0"
          >
            Ver catálogo completo
            <ArrowRight className="ml-2 h-3.5 w-3.5 transition-transform group-hover:translate-x-1 motion-reduce:transform-none" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-xl border border-border/60 bg-card p-4 space-y-4 animate-pulse">
                <div className="w-full h-72 bg-muted rounded-lg" />
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="h-8 bg-muted rounded w-full" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="border border-dashed border-tamboril-gold/30 bg-card/60 rounded-2xl p-12 text-center space-y-4">
            <h3 className="text-2xl font-serif font-medium text-foreground">
              Catálogo em atualização
            </h3>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto font-light leading-relaxed">
              No momento não há peças publicadas nesta vitrine. Fale com o ateliê pelo WhatsApp para consultar disponibilidade ou encomendas sob medida.
            </p>
            <Button
              asChild
              variant="outline"
              className="border-tamboril-gold/60 text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-obsidian font-semibold text-xs"
            >
              <a
                href={buildWhatsAppUrl('Olá! Gostaria de consultar a disponibilidade de peças no catálogo da Tamboril.')}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                Falar com o ateliê no WhatsApp
              </a>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-10">
            {products.map((product) => {
              const currency = product.currency || manifest.currency || 'BRL';
              const locale = manifest.locale || 'pt-BR';
              const compareAt = product.compareAtPrice ?? product.originalPrice ?? null;
              const hasCompareAt = typeof compareAt === 'number' && compareAt > product.price;
              const isOutOfStock = product.inStock === false || product.availability === 'sold';
              const pixPrice = product.pixDiscountPercent
                ? product.price * (1 - product.pixDiscountPercent / 100)
                : product.price;
              const hasDims =
                product.dimensions.length > 0 || product.dimensions.width > 0 || product.dimensions.height > 0;
              const metaLabel = product.woodType || product.brand || product.categoryObj?.name || 'Catálogo';

              return (
                <article
                  key={product.id}
                  className="group bg-card rounded-xl border border-border/60 overflow-hidden hover:border-tamboril-gold/50 transition-all duration-500 flex flex-col justify-between"
                >
                  <Link
                    to={`/produto/${product.slug}`}
                    className="relative aspect-[4/3] overflow-hidden bg-tamboril-obsidian block"
                  >
                    {product.featuredImage ? (
                      <img
                        src={product.featuredImage}
                        alt={product.name}
                        className={`w-full h-full object-cover transition-all duration-700 ${
                          isOutOfStock
                            ? 'grayscale opacity-70'
                            : 'grayscale-[15%] group-hover:grayscale-0 group-hover:scale-105 motion-reduce:transform-none'
                        }`}
                        loading="lazy"
                      />
                    ) : (
                      <ProductImageFallback name={product.name} />
                    )}

                    <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
                      <span className="px-2.5 py-1 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono uppercase tracking-widest text-tamboril-gold border border-tamboril-gold/30">
                        {product.isUnique ? 'Exemplar Único' : 'Série pequena'}
                      </span>
                      {isOutOfStock && (
                        <span className="px-2.5 py-1 rounded bg-red-950/90 backdrop-blur-md text-[10px] font-mono uppercase tracking-widest text-red-200 border border-red-700/60">
                          Esgotado
                        </span>
                      )}
                    </div>

                    {product.serialNumber && (
                      <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono text-zinc-300 border border-white/10">
                        {product.serialNumber}
                      </div>
                    )}
                  </Link>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground uppercase tracking-wider mb-2 gap-2">
                        <span className="text-tamboril-gold font-medium truncate max-w-[60%]">{metaLabel}</span>
                        {hasDims && (
                          <span className="shrink-0">
                            {product.dimensions.length} × {product.dimensions.width} × {product.dimensions.height} cm
                          </span>
                        )}
                      </div>

                      <Link to={`/produto/${product.slug}`}>
                        <h3 className="text-xl font-serif font-medium text-foreground group-hover:text-tamboril-gold transition-colors line-clamp-1 leading-snug">
                          {product.name}
                        </h3>
                      </Link>

                      <p className="text-xs text-muted-foreground/85 line-clamp-2 mt-2 font-sans font-light leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-border/40 space-y-4">
                      <div>
                        {hasCompareAt && (
                          <p className="text-[11px] font-mono text-muted-foreground line-through">
                            De {formatStoreCurrency(compareAt, currency, locale)}
                          </p>
                        )}
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-xl font-mono font-medium text-foreground tracking-tight">
                            {formatStoreCurrency(pixPrice, currency, locale)}
                          </span>
                          {product.pixDiscountPercent && (
                            <span className="text-[11px] font-mono text-tamboril-gold">
                              à vista no PIX ({product.pixDiscountPercent}% off)
                            </span>
                          )}
                        </div>
                        {product.installmentPrice && (
                          <p className="text-[11px] text-muted-foreground/80 mt-0.5 font-light">
                            ou {product.installmentPrice.installments}x de{' '}
                            {formatStoreCurrency(product.installmentPrice.amount, currency, locale)} sem juros
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full min-h-10 text-xs font-mono uppercase tracking-wider border-border/80 hover:border-tamboril-gold text-foreground rounded-lg"
                          asChild
                        >
                          <Link to={`/produto/${product.slug}`}>Ficha técnica</Link>
                        </Button>
                        <Button
                          size="sm"
                          disabled={isOutOfStock}
                          className="w-full min-h-10 text-xs font-mono uppercase tracking-wider bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold rounded-lg shadow-sm"
                          asChild
                        >
                          <Link to={`/produto/${product.slug}`}>
                            {isOutOfStock ? 'Indisponível' : 'Comprar peça'}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedProducts;

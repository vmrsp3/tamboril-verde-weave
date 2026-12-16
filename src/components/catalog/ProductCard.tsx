import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import ProductImageFallback from '@/components/catalog/ProductImageFallback';
import { formatStoreCurrency } from '@/lib/productAdapter';
import { useStoreManifest } from '@/hooks/useStoreManifest';
import { Product } from '@/types/product';

interface ProductCardProps {
  product: Product;
}

export const ProductCard = ({ product }: ProductCardProps) => {
  const { manifest } = useStoreManifest();
  const currency = product.currency || manifest.currency || 'BRL';
  const locale = manifest.locale || 'pt-BR';

  const compareAt = product.compareAtPrice ?? product.originalPrice ?? null;
  const hasCompareAt = typeof compareAt === 'number' && compareAt > product.price;
  const isOutOfStock = product.inStock === false || product.availability === 'sold';
  const hasDims =
    product.dimensions.length > 0 || product.dimensions.width > 0 || product.dimensions.height > 0;
  const metaLabel = product.woodType || product.brand || product.categoryObj?.name || 'Catálogo';

  const pixPrice = product.pixDiscountPercent
    ? product.price * (1 - product.pixDiscountPercent / 100)
    : product.price;

  return (
    <article className="group bg-card rounded-xl border border-border/60 overflow-hidden hover:border-tamboril-gold/50 transition-all duration-500 flex flex-col justify-between">
      <Link to={`/produto/${product.slug}`} className="relative aspect-[4/3] overflow-hidden bg-tamboril-obsidian block">
        {product.featuredImage ? (
          <img
            src={product.featuredImage}
            alt={product.name}
            className={`w-full h-full object-cover transition-all duration-700 ${
              isOutOfStock
                ? 'grayscale opacity-70'
                : 'grayscale-[15%] group-hover:grayscale-0 group-hover:scale-105'
            }`}
            loading="lazy"
          />
        ) : (
          <ProductImageFallback name={product.name} />
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
          {product.isUnique && (
            <span className="px-2.5 py-1 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono uppercase tracking-widest text-tamboril-gold border border-tamboril-gold/30">
              Exemplar Único
            </span>
          )}
          {isOutOfStock && (
            <span className="px-2.5 py-1 rounded bg-red-950/90 backdrop-blur-md text-[10px] font-mono uppercase tracking-widest text-red-200 border border-red-700/60">
              Esgotado
            </span>
          )}
          {!isOutOfStock && product.hasVariants && (product.variants?.length ?? 0) > 0 && (
            <span className="px-2.5 py-1 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono uppercase tracking-widest text-tamboril-cream border border-white/15">
              {product.variants!.length} Opções
            </span>
          )}
          {!isOutOfStock &&
            !product.isUnique &&
            typeof product.stockQty === 'number' &&
            product.stockQty > 0 &&
            product.stockQty <= 5 && (
              <span className="px-2.5 py-1 rounded bg-amber-950/85 backdrop-blur-md text-[10px] font-mono text-amber-200 border border-amber-700/50">
                Restam {product.stockQty} un.
              </span>
            )}
        </div>

        {product.serialNumber && (
          <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono text-zinc-300 border border-white/10">
            {product.serialNumber}
          </div>
        )}
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground uppercase tracking-wider mb-2">
            <span className="text-tamboril-gold font-medium truncate max-w-[60%]">{metaLabel}</span>
            {hasDims && (
              <span>
                {product.dimensions.length}×{product.dimensions.width}×{product.dimensions.height} cm
              </span>
            )}
          </div>

          <Link to={`/produto/${product.slug}`}>
            <h3 className="text-lg font-serif font-medium text-foreground group-hover:text-tamboril-gold transition-colors line-clamp-1 leading-snug">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-muted-foreground/80 line-clamp-2 mt-1.5 font-sans font-light leading-relaxed">
            {product.description}
          </p>
        </div>

        <div className="pt-3 border-t border-border/40 space-y-3">
          <div>
            {hasCompareAt && (
              <p className="text-[11px] font-mono text-muted-foreground line-through">
                De {formatStoreCurrency(compareAt, currency, locale)}
              </p>
            )}
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-mono font-medium text-foreground tracking-tight">
                {formatStoreCurrency(pixPrice, currency, locale)}
              </span>
              {product.pixDiscountPercent && (
                <span className="text-[10px] font-mono text-tamboril-gold">
                  PIX ({product.pixDiscountPercent}% off)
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
              className="w-full text-xs font-mono uppercase tracking-wider border-border/80 hover:border-tamboril-gold text-foreground rounded-lg"
              asChild
            >
              <Link to={`/produto/${product.slug}`}>Ficha</Link>
            </Button>
            <Button
              size="sm"
              disabled={isOutOfStock}
              className="w-full text-xs font-mono uppercase tracking-wider bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold rounded-lg shadow-sm"
              asChild
            >
              <Link to={`/produto/${product.slug}`}>{isOutOfStock ? 'Indisponível' : 'Adquirir'}</Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;

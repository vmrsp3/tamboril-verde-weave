import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Product } from '@/types/product';

interface ProductCardProps {
  product: Product;
}

export const ProductCard = ({ product }: ProductCardProps) => {
  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const pixPrice = product.pixDiscountPercent
    ? product.price * (1 - product.pixDiscountPercent / 100)
    : product.price;

  return (
    <article className="group bg-card rounded-xl border border-border/60 overflow-hidden hover:border-tamboril-gold/50 transition-all duration-500 flex flex-col justify-between">
      {/* Media Container - Clean Museum Framing */}
      <Link to={`/produto/${product.slug}`} className="relative aspect-[4/3] overflow-hidden bg-tamboril-obsidian block">
        <img
          src={product.featuredImage}
          alt={product.name}
          className="w-full h-full object-cover grayscale-[15%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-700"
          loading="lazy"
        />

        {/* Minimalist Top Chips */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
          {product.isUnique && (
            <span className="px-2.5 py-1 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono uppercase tracking-widest text-tamboril-gold border border-tamboril-gold/30">
              Exemplar Único
            </span>
          )}
        </div>

        {product.serialNumber && (
          <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-black/75 backdrop-blur-md text-[10px] font-mono text-zinc-300 border border-white/10">
            {product.serialNumber}
          </div>
        )}
      </Link>

      {/* Content - Gallery Legend */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          {/* Metadata Header */}
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground uppercase tracking-wider mb-2">
            <span className="text-tamboril-gold font-medium">{product.woodType}</span>
            <span>{product.dimensions.length}×{product.dimensions.width}×{product.dimensions.height} cm</span>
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

        {/* Pricing & CTA */}
        <div className="pt-3 border-t border-border/40 space-y-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-mono font-medium text-foreground tracking-tight">
                {formatCurrency(pixPrice)}
              </span>
              {product.pixDiscountPercent && (
                <span className="text-[10px] font-mono text-tamboril-gold">
                  PIX ({product.pixDiscountPercent}% off)
                </span>
              )}
            </div>
            {product.installmentPrice && (
              <p className="text-[11px] text-muted-foreground/80 mt-0.5 font-light">
                ou {product.installmentPrice.installments}x de {formatCurrency(product.installmentPrice.amount)} sem juros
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
              <Link to={`/produto/${product.slug}`}>
                Ficha
              </Link>
            </Button>
            <Button
              size="sm"
              className="w-full text-xs font-mono uppercase tracking-wider bg-tamboril-gold hover:bg-tamboril-gold-dark text-tamboril-obsidian font-semibold rounded-lg shadow-sm"
              asChild
            >
              <Link to={`/produto/${product.slug}`}>
                Adquirir
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;

import { ImageOff } from 'lucide-react';

interface ProductImageFallbackProps {
  name?: string;
  compact?: boolean;
  className?: string;
}

export const ProductImageFallback = ({
  name,
  compact = false,
  className = '',
}: ProductImageFallbackProps) => {
  if (compact) {
    return (
      <div
        className={`flex items-center justify-center bg-tamboril-obsidian text-muted-foreground/70 ${className}`}
        aria-label={name ? `${name} (sem foto cadastrada)` : 'Sem foto cadastrada'}
      >
        <ImageOff className="h-4 w-4 text-tamboril-gold/50" />
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-tamboril-obsidian via-card to-tamboril-obsidian px-4 text-center ${className}`}
      aria-label={name ? `${name} (sem foto cadastrada)` : 'Sem foto cadastrada'}
    >
      <div className="w-11 h-11 rounded-full border border-tamboril-gold/25 bg-black/40 flex items-center justify-center">
        <ImageOff className="h-5 w-5 text-tamboril-gold/60" />
      </div>
      <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground/80">
        Sem foto cadastrada
      </span>
    </div>
  );
};

export default ProductImageFallback;

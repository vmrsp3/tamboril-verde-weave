import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight,
  MessageCircle
} from 'lucide-react';
import { CATEGORY_GROUPS } from '@/data/categories';

interface CategoriesMegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CategoriesMegaMenu = ({ isOpen, onClose }: CategoriesMegaMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);

  // Fechar ao clicar fora ou pressionar ESC
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        // Ignorar se o clique veio do botão disparador
        const trigger = (event.target as HTMLElement)?.closest('[data-categories-trigger]');
        if (!trigger) {
          onClose();
        }
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleConcierge = () => {
    onClose();
    const text = encodeURIComponent('Olá! Gostaria de consultar a disponibilidade de peças decorativas de pequeno/médio porte na TamborilArt.');
    window.open(`https://api.whatsapp.com/send/?phone=5564984128963&text=${text}&type=phone_number&app_absent=0`, '_blank');
  };

  return (
    <div
      ref={menuRef}
      className={`absolute top-full left-0 right-0 w-full bg-tamboril-obsidian border-b-2 border-tamboril-gold/40 shadow-[0_30px_70px_rgba(0,0,0,0.98)] z-40 transition-all duration-300 ease-out origin-top ${
        isOpen
          ? 'opacity-100 scale-y-100 pointer-events-auto visible'
          : 'opacity-0 scale-y-95 pointer-events-none invisible'
      }`}
      aria-hidden={!isOpen}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Header of the Tray */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 mb-6 border-b border-border/60 gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-tamboril-gold animate-pulse" />
              <span className="text-xs uppercase tracking-widest text-tamboril-gold font-bold">
                Linhas de Pequeno & Médio Porte
              </span>
            </div>
            <h3 className="text-xl font-serif font-bold text-foreground mt-0.5">
              Acervo de Peças Decorativas & Utilitárias
            </h3>
          </div>
          <Link
            to="/catalogo"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-tamboril-gold hover:text-tamboril-gold-dark hover:underline transition-colors shrink-0"
          >
            <span>Ver acervo completo no Catálogo</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 4 Thematic Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {CATEGORY_GROUPS.map((group, groupIndex) => (
            <div key={groupIndex} className="space-y-3">
              <div className="pb-2 border-b border-border/40">
                <h4 className="text-sm font-serif font-bold text-foreground tracking-wide flex items-center justify-between">
                  <span>{group.title}</span>
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5 font-light">
                  {group.description}
                </p>
              </div>

              <div className="space-y-1.5">
                {group.categories.map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <Link
                      key={cat.slug}
                      to={`/catalogo?categoria=${cat.slug}`}
                      onClick={onClose}
                      className="group flex items-start gap-3 p-2.5 rounded-xl border border-transparent hover:border-tamboril-gold/30 hover:bg-tamboril-gold/10 transition-all duration-200"
                    >
                      <div className="w-8 h-8 rounded-lg bg-secondary/80 border border-border group-hover:border-tamboril-gold/40 group-hover:bg-tamboril-gold/20 flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                        <Icon className="h-4 w-4 text-tamboril-gold group-hover:scale-110 transition-transform" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-foreground group-hover:text-tamboril-gold transition-colors leading-snug">
                          {cat.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5 font-light">
                          {cat.sub}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Concierge & Custom Order Bar */}
        <div className="mt-8 pt-5 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-4 bg-card border border-border/80 rounded-xl px-5 py-3.5">
          <div className="text-xs text-muted-foreground text-center sm:text-left">
            <span className="font-semibold text-foreground">Sob Medida & Consultoria:</span>{' '}
            Precisa de dimensões especiais ou deseja encomendar uma peça exclusiva de raiz?
          </div>
          <button
            onClick={handleConcierge}
            className="inline-flex items-center gap-2 text-xs font-semibold bg-tamboril-gold/15 text-tamboril-gold hover:bg-tamboril-gold hover:text-tamboril-obsidian px-3.5 py-1.5 rounded-lg border border-tamboril-gold/30 transition-all shrink-0"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Consultar Concierge</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategoriesMegaMenu;
